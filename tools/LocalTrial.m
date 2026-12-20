// Portable local preview for the mobile build. No shared disk directory,
// no Internet dependency and no listener until the user chooses Start.
#import <Cocoa/Cocoa.h>
#import <CoreImage/CoreImage.h>
#import <arpa/inet.h>
#import <fcntl.h>
#import <ifaddrs.h>
#import <net/if.h>
#import <sys/socket.h>
#import <unistd.h>

static BOOL localIPv4(uint32_t host) {
    return host>>24==10 || host>>20==0xac1 || host>>16==0xc0a8;
}

static NSArray<NSDictionary *> *networks(void) {
    NSMutableArray *interfaces=[NSMutableArray array];
    struct ifaddrs *list=NULL;
    if (getifaddrs(&list)) return @[];
    for (struct ifaddrs *p=list;p;p=p->ifa_next) {
        if (!p->ifa_addr || !p->ifa_netmask || p->ifa_addr->sa_family!=AF_INET) continue;
        if (!(p->ifa_flags&IFF_UP) || !(p->ifa_flags&IFF_RUNNING) ||
            p->ifa_flags&(IFF_LOOPBACK|IFF_POINTOPOINT)) continue;
        NSString *name=@(p->ifa_name);
        if (![name hasPrefix:@"en"] && ![name hasPrefix:@"bridge"]) continue;
        struct in_addr ip=((struct sockaddr_in *)p->ifa_addr)->sin_addr;
        uint32_t mask=((struct sockaddr_in *)p->ifa_netmask)->sin_addr.s_addr;
        if (!mask || !localIPv4(ntohl(ip.s_addr))) continue;
        char text[INET_ADDRSTRLEN];
        if (!inet_ntop(AF_INET,&ip,text,sizeof(text))) continue;
        [interfaces addObject:@{@"name":name,@"ip":@(text),@"mask":@(mask)}];
    }
    freeifaddrs(list);
    return [interfaces sortedArrayUsingDescriptors:@[[NSSortDescriptor sortDescriptorWithKey:@"name" ascending:YES]]];
}

static BOOL sendBuffer(int fd, NSData *data) {
    const uint8_t *ptr=data.bytes;
    size_t left=data.length;
    while (left>0) {
        ssize_t sent=send(fd,ptr,left,0);
        if (sent<=0) return NO;
        ptr+=sent;left-=sent;
    }
    return YES;
}

static void serve(int fd, NSDictionary<NSString *,NSArray *> *site, NSString *prefix) {
    int one=1;
    struct timeval t={5,0};
    setsockopt(fd,SOL_SOCKET,SO_NOSIGPIPE,&one,sizeof(one));
    setsockopt(fd,SOL_SOCKET,SO_SNDTIMEO,&t,sizeof(t));
    setsockopt(fd,SOL_SOCKET,SO_RCVTIMEO,&t,sizeof(t));
    fcntl(fd,F_SETFL,fcntl(fd,F_GETFL)&~O_NONBLOCK);
    char request[8193]={0};size_t used=0;
    while (used<sizeof(request)-1) {
        ssize_t n=recv(fd,request+used,sizeof(request)-1-used,0);
        if (n<1) return;
        used+=n;
        if (strstr(request,"\r\n\r\n")) break;
    }
    char *end=strstr(request,"\r\n");
    if (!end) return;
    *end=0;
    NSString *line=[NSString stringWithUTF8String:request];
    NSArray *fields=[line componentsSeparatedByString:@" "];
    NSString *method=fields.firstObject;
    NSString *path=fields.count==3?[fields[1] componentsSeparatedByString:@"?"].firstObject:@"";
    // Only match exact, preloaded URL keys. Never turn a request into a file path.
    BOOL allowed=[method isEqual:@"GET"]||[method isEqual:@"HEAD"];
    BOOL valid=[path hasPrefix:prefix];
    NSArray *entry=valid&&allowed?site[[path substringFromIndex:prefix.length]]:nil;
    NSString *status=entry?@"200 OK":allowed?@"404 Not Found":@"405 Method Not Allowed";
    NSData *body=entry?entry[0]:[NSData data];
    NSString *head=[NSString stringWithFormat:
      @"HTTP/1.1 %@\r\nContent-Type: %@\r\nContent-Length: %lu\r\n"
      @"Connection: close\r\nX-Content-Type-Options: nosniff\r\n"
      @"Referrer-Policy: no-referrer\r\nCross-Origin-Resource-Policy: same-origin\r\n"
      @"Cache-Control: private, no-store\r\n\r\n",
      status,entry?entry[1]:@"text/plain",(unsigned long)body.length];
    if (sendBuffer(fd,[head dataUsingEncoding:NSUTF8StringEncoding]) && [method isEqual:@"GET"]) sendBuffer(fd,body);
}

static NSDictionary *loadSite(void) {
    NSBundle *bundle=NSBundle.mainBundle;
    NSArray *list=[NSArray arrayWithContentsOfURL:[bundle URLForResource:@"site" withExtension:@"plist"]];
    NSDictionary *types=@{@"bin":@"application/octet-stream",@"txt":@"text/plain; charset=utf-8",
        @"html":@"text/html; charset=utf-8",@"svg":@"image/svg+xml",@"webp":@"image/webp",
        @"js":@"application/javascript; charset=utf-8",@"png":@"image/png",
        @"woff2":@"font/woff2",@"webmanifest":@"application/manifest+json"};
    NSURL *folder=[bundle.resourceURL URLByAppendingPathComponent:@"Site"];
    NSMutableDictionary *site=[NSMutableDictionary dictionary];
    for (NSString *key in list) {
        if ([key hasPrefix:@"/"] || [key containsString:@".."]) return nil;
        NSData *data=[NSData dataWithContentsOfURL:[folder URLByAppendingPathComponent:key]];
        NSString *type=types[key.pathExtension];
        if (!data.length || !type) return nil;
        site[key]=@[data,type];
    }
    if (!site[@"index.html"] || !site[@"quick/index.html"]) return nil;
    site[@""]=site[@"index.html"];
    site[@"quick/"]=site[@"quick/index.html"];
    return site.copy;
}

@interface Trial : NSObject <NSApplicationDelegate>
@property (strong) NSWindow *window;
@property (strong) NSImageView *code;
@property (strong) NSTextField *hint,*address;
@property (strong) NSPopUpButton *interface;
@property (strong) NSButton *toggle,*linkButton,*refresh;
@property (strong) NSArray *interfaces;
@property (strong) NSDictionary *site;
@property (strong) dispatch_source_t source;
@property (copy) NSString *url;
@property BOOL testing;
@end

@implementation Trial
- (BOOL)start:(NSDictionary *)link {
    if (!self.site || !link || self.source) return NO;
    int listener=socket(AF_INET,SOCK_STREAM,0);
    if (listener<0) return NO;
    struct sockaddr_in addr={.sin_len=sizeof(addr),.sin_family=AF_INET};
    if (inet_pton(AF_INET,[link[@"ip"] UTF8String],&addr.sin_addr)!=1) {close(listener);return NO;}
    // Reuse the same origin for saves on subsequent launches where possible.
    int on=1;
    setsockopt(listener,SOL_SOCKET,SO_REUSEADDR,&on,sizeof(on));
    addr.sin_port=self.testing?0:htons(18602);
    if (bind(listener,(struct sockaddr *)&addr,sizeof(addr))) {
        addr.sin_port=0;
        if (bind(listener,(struct sockaddr *)&addr,sizeof(addr))) {close(listener);return NO;}
    }
    socklen_t len=sizeof(addr);
    if (getsockname(listener,(struct sockaddr *)&addr,&len) || listen(listener,16) ||
        fcntl(listener,F_SETFL,fcntl(listener,F_GETFL)|O_NONBLOCK)) {close(listener);return NO;}
    NSString *token=[NSUUID.UUID.UUIDString stringByReplacingOccurrencesOfString:@"-" withString:@""].lowercaseString;
    NSString *prefix=[NSString stringWithFormat:@"/%@/",token];
    self.url=[NSString stringWithFormat:@"http://%@:%d%@?mode=lite",link[@"ip"],ntohs(addr.sin_port),prefix];
    uint32_t mask=[link[@"mask"] unsignedIntValue],local=addr.sin_addr.s_addr;
    BOOL testing=self.testing;
    NSDictionary *site=self.site;
    dispatch_semaphore_t slots=dispatch_semaphore_create(16);
    dispatch_queue_t workers=dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0);
    dispatch_source_t source=dispatch_source_create(DISPATCH_SOURCE_TYPE_READ,listener,0,dispatch_get_main_queue());
    if (!source) {close(listener);return NO;}
    dispatch_source_set_event_handler(source,^{
        for (int i=0;i<16;i++) {
            struct sockaddr_in remote;socklen_t n=sizeof(remote);
            int fd=accept(listener,(struct sockaddr *)&remote,&n);
            if (fd<0) break;
            uint32_t ip=remote.sin_addr.s_addr;
            if ((ip&mask)!=(local&mask) || (testing?ip!=local:!localIPv4(ntohl(ip))) ||
                dispatch_semaphore_wait(slots,DISPATCH_TIME_NOW)) {
                close(fd);continue;
            }
            dispatch_async(workers,^{
                @autoreleasepool {serve(fd,site,prefix);}
                close(fd);dispatch_semaphore_signal(slots);
            });
        }
    });
    dispatch_source_set_cancel_handler(source,^{close(listener);});
    self.source=source;
    dispatch_resume(source);
    return YES;
}
- (void)stop {
    if (self.source) dispatch_source_cancel(self.source);
    self.source=nil;self.url=nil;
}


- (CIImage *)symbol {
    CIFilter *qr=[CIFilter filterWithName:@"CIQRCodeGenerator"];
    [qr setValue:[self.url dataUsingEncoding:NSUTF8StringEncoding] forKey:@"inputMessage"];
    [qr setValue:@"M" forKey:@"inputCorrectionLevel"];
    CIImage *image=qr.outputImage;
    return [image imageByApplyingTransform:CGAffineTransformMakeScale(10,10)];
}
- (NSImage *)qrImage {
    CIImage *qr=self.symbol;
    CIContext *ctx=[CIContext context];
    CGImageRef image=[ctx createCGImage:qr fromRect:qr.extent];
    NSImage *result=[[NSImage alloc] initWithCGImage:image size:NSZeroSize];
    CGImageRelease(image);
    return result;
}
- (NSTextField *)label:(NSString *)s frame:(NSRect)frame point:(CGFloat)size bold:(BOOL)bold {
    NSTextField *l=[NSTextField wrappingLabelWithString:s];
    l.frame=frame;
    l.font=[NSFont systemFontOfSize:size weight:bold?NSFontWeightSemibold:NSFontWeightRegular];
    l.textColor=[NSColor colorWithSRGBRed:.08 green:.24 blue:.23 alpha:1];
    [self.window.contentView addSubview:l];
    return l;
}
- (void)refreshInterfaces:(id)sender {
    self.interfaces=networks();
    [self.interface removeAllItems];
    for (NSDictionary *link in self.interfaces)
        [self.interface addItemWithTitle:[NSString stringWithFormat:@"%@  ·  %@",link[@"name"],link[@"ip"]]];
    self.toggle.enabled=self.site && self.interfaces.count;
    self.interface.enabled=self.toggle.enabled;
    self.hint.stringValue=!self.site?@"未找到完整的手机试玩资源，请从原文件夹重新复制应用。":
        self.interfaces.count?@"手机和 Mac 连到同一可信 Wi-Fi。开启后用系统相机扫码，在 Safari 或 Chrome 里点「进入校园」。":
        @"还没有可用的局域网地址。请连接 Wi-Fi 或自己的热点，然后点刷新。";
    self.address.stringValue=@"尚未开启　·　手机和电脑可以分别保存进度";
}
- (void)copyLink:(id)sender {
    if (!self.url) return;
    [NSPasteboard.generalPasteboard clearContents];
    [NSPasteboard.generalPasteboard setString:self.url forType:NSPasteboardTypeString];
    self.linkButton.title=@"已复制";
}
- (void)change:(id)sender {
    if (self.source) {
        [self stop];
        self.toggle.title=@"开启扫码";
        self.code.image=NSApp.applicationIconImage;
        self.linkButton.enabled=NO;
        self.refresh.enabled=YES;
        [self refreshInterfaces:nil];return;
    }
    NSInteger i=self.interface.indexOfSelectedItem;
    if (i<0 || ![self start:self.interfaces[i]]) {
        self.hint.stringValue=@"连接已变更或无法开启。请刷新网络，重新选择 Wi-Fi 对应的地址。";
        return;
    }
    self.linkButton.title=@"复制链接";
    self.interface.enabled=NO;self.refresh.enabled=NO;self.linkButton.enabled=YES;
    self.toggle.title=@"停止扫码";
    self.hint.stringValue=@"用手机系统相机扫左边的二维码。请保持此窗口开启，首次载入约 12.3 MB。扫码失败可以复制链接。";
    self.address.stringValue=[NSString stringWithFormat:@"已开启　·　%@　·　仅限同一子网",self.interfaces[i][@"ip"]];
    self.code.image=self.qrImage;
}
- (void)applicationDidFinishLaunching:(NSNotification *)notice {
    self.site=loadSite();
    if (self.testing) {
        NSDictionary *link=@{@"ip":@"127.0.0.1",@"mask":@(UINT32_MAX)};
        if (![self start:link]) exit(3);
        CIImage *image=self.symbol;
        CIImage *white=[CIImage imageWithColor:[CIColor colorWithRed:1 green:1 blue:1]];
        CIImage *canvas=[[image imageByCompositingOverImage:white] imageByCroppingToRect:CGRectInset(image.extent,-48,-48)];
        CIDetector *check=[CIDetector detectorOfType:CIDetectorTypeQRCode context:nil options:@{CIDetectorAccuracy:CIDetectorAccuracyHigh}];
        CIQRCodeFeature *code=(CIQRCodeFeature *)[check featuresInImage:canvas].firstObject;
        if (!self.qrImage || ![code.messageString isEqual:self.url]) {fprintf(stderr,"QR error\n");exit(4);}
        printf("%s\n",self.url.UTF8String);fflush(stdout);
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,150*NSEC_PER_SEC),dispatch_get_main_queue(),^{exit(0);});
        return;
    }
    self.window=[[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,610,353)
        styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable
        backing:NSBackingStoreBuffered defer:NO];
    self.window.title=@"九龙湖来信  ·  手机试玩";
    self.window.releasedWhenClosed=NO;
    self.window.appearance=[NSAppearance appearanceNamed:NSAppearanceNameAqua];
    self.window.backgroundColor=[NSColor colorWithSRGBRed:.969 green:.967 blue:.941 alpha:1];
    NSView *content=self.window.contentView;
    NSView *paper=[[NSView alloc] initWithFrame:NSMakeRect(28,91,232,232)];
    paper.wantsLayer=YES;paper.layer.backgroundColor=NSColor.whiteColor.CGColor;
    paper.layer.cornerRadius=12;[content addSubview:paper];
    self.code=[[NSImageView alloc] initWithFrame:NSMakeRect(25,25,182,182)];
    self.code.imageScaling=NSImageScaleProportionallyUpOrDown;
    self.code.image=NSApp.applicationIconImage;
    [paper addSubview:self.code];
    [self label:@"九龙湖来信" frame:NSMakeRect(289,278,292,42) point:29 bold:YES];
    [self label:@"v2.0　·　同一 Wi-Fi 扫码试玩" frame:NSMakeRect(290,256,290,24) point:13 bold:YES];
    self.hint=[self label:@"" frame:NSMakeRect(290,177,290,68) point:14 bold:NO];
    self.interface=[[NSPopUpButton alloc] initWithFrame:NSMakeRect(286,145,225,31) pullsDown:NO];
    [content addSubview:self.interface];
    self.refresh=[NSButton buttonWithTitle:@"刷新" target:self action:@selector(refreshInterfaces:)];
    self.refresh.frame=NSMakeRect(508,145,76,31);[content addSubview:self.refresh];
    self.toggle=[NSButton buttonWithTitle:@"开启扫码" target:self action:@selector(change:)];
    self.toggle.frame=NSMakeRect(285,96,149,36);
    self.toggle.controlSize=NSControlSizeLarge;
    self.toggle.bezelColor=[NSColor colorWithSRGBRed:.055 green:.279 blue:.257 alpha:1];
    [content addSubview:self.toggle];
    self.linkButton=[NSButton buttonWithTitle:@"复制链接" target:self action:@selector(copyLink:)];
    self.linkButton.frame=NSMakeRect(438,96,146,36);self.linkButton.controlSize=NSControlSizeLarge;
    self.linkButton.enabled=NO;[content addSubview:self.linkButton];
    self.address=[self label:@"" frame:NSMakeRect(30,49,551,25) point:13 bold:YES];
    [self label:@"仅传送试玩网页。链接在停止或退出后失效，不会传送电脑上的存档和相册。" frame:NSMakeRect(30,18,560,25) point:12 bold:NO];
    [self refreshInterfaces:nil];
    [self.window center];[self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app {return YES;}
- (void)applicationWillTerminate:(NSNotification *)notice {[self stop];}
@end

int main(int argc,const char *argv[]) {
    @autoreleasepool {
        NSApplication *app=NSApplication.sharedApplication;
        Trial *trial=[Trial new];
        trial.testing=[NSProcessInfo.processInfo.arguments containsObject:@"--local-test"];
        app.delegate=trial;
        [app setActivationPolicy:trial.testing?NSApplicationActivationPolicyAccessory:NSApplicationActivationPolicyRegular];
        NSMenu *bar=[NSMenu new],*menu=[NSMenu new];
        NSMenuItem *item=[bar addItemWithTitle:@"" action:nil keyEquivalent:@""];
        [menu addItemWithTitle:@"退出手机试玩" action:@selector(terminate:) keyEquivalent:@"q"];
        item.submenu=menu;app.mainMenu=bar;
        [app run];
    }
    return 0;
}
