#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import "../../tools/HandsetPhotos.h"

@interface Campus : NSObject <NSApplicationDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate, NSWindowDelegate>
@property NSWindow *window;
@property WKWebView *view;
@property NSURL *store;
@property NSURL *game;
@property BOOL testing;
@property BOOL benchmarking;
@end

@implementation Campus
- (NSURL *)saveURL {
    return [self.store URLByAppendingPathComponent:@"progress.json"];
}

- (BOOL)record:(NSString *)text {
    if (![text isKindOfClass:NSString.class] || text.length > 65536) return NO;
    NSData *data = [text dataUsingEncoding:NSUTF8StringEncoding];
    if (!data || data.length > 65536) return NO;
    id json = [NSJSONSerialization JSONObjectWithData:data options:0 error:NULL];
    if (![json isKindOfClass:NSDictionary.class] || ![json[@"pos"] isKindOfClass:NSArray.class]) return NO;
    return [data writeToURL:self.saveURL options:NSDataWritingAtomic error:NULL];
}

- (void)notice:(NSString *)text {
    [self.view evaluateJavaScript:[NSString stringWithFormat:@"window.campusNotice?.('%@')",text] completionHandler:nil];
}

- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    if (!message.frameInfo.isMainFrame || ![message.body isKindOfClass:NSDictionary.class]) return;
    NSDictionary *body=message.body;
    if ([body[@"type"] isEqual:@"save"]) {
        if (![self record:body[@"state"]]) [self notice:@"存档失败，请检查磁盘"];
        else if ([body[@"manual"] boolValue]) [self notice:@"进度已保存"];
    } else if ([body[@"type"] isEqual:@"album"]) {
        if (!WriteHandsetAlbum(self.store,body[@"items"])) [self notice:@"相册写入失败，仅保留在本次游戏中"];
    } else if ([body[@"type"] isEqual:@"photo"] && [body[@"data"] isKindOfClass:NSString.class]) {
        NSData *photo=[[NSData alloc] initWithBase64EncodedString:body[@"data"] options:0];
        NSString *name=[NSString stringWithFormat:@"九龙湖-%.0f.jpg",NSDate.date.timeIntervalSince1970*1000];
        BOOL ok=[photo writeToURL:[self.store URLByAppendingPathComponent:name] options:NSDataWritingWithoutOverwriting error:NULL];
        [self notice:ok ? @"照片已保存" : @"照片保存失败"];
    }
}

// Pass the payload directly without compiling or caching 336 JS source files.
// Only our main frame can request a strict, flat filename from the material bank.
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message replyHandler:(void (^)(id, NSString *))reply {
    NSString *key=message.body;
    if (!message.frameInfo.isMainFrame || ![message.name isEqual:@"hdMaterial"] || ![key isKindOfClass:NSString.class] || key.length>23 ||
        [key rangeOfString:@"\\A[a-z]{1,16}-[01][0-6]\\z" options:NSRegularExpressionSearch].location==NSNotFound) {
        reply(nil,@"无效材质请求");return;
    }
    NSURL *folder=[self.game.URLByDeletingLastPathComponent URLByAppendingPathComponent:@"packs/pbr" isDirectory:YES];
    NSURL *url=[folder URLByAppendingPathComponent:[key stringByAppendingPathExtension:@"js"]];
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        @autoreleasepool{
            NSData *data=[NSData dataWithContentsOfURL:url options:NSDataReadingMappedIfSafe error:NULL];
            NSUInteger idx=key.length-3;
            NSString *head=[NSString stringWithFormat:@"globalThis.seuTile(\"%@\",%C,%C,\"",[key substringToIndex:idx],[key characterAtIndex:idx+1],[key characterAtIndex:idx+2]];
            const NSUInteger off=head.length,length=data.length;
            NSString *payload=nil;
            if(length>off+4 && length<=5700000 && !memcmp(data.bytes,head.UTF8String,off) && !memcmp((const uint8_t *)data.bytes+length-4,"\");\n",4)) {
                payload=[[NSString alloc] initWithBytes:(const uint8_t *)data.bytes+off length:length-off-4 encoding:NSASCIIStringEncoding];
            }
            dispatch_async(dispatch_get_main_queue(),^{reply(payload,payload?nil:@"缺少材质或文件损坏");});
        }
    });
}

- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))reply {
    reply([action.request.URL.path isEqual:self.game.path] ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)applicationDidFinishLaunching:(NSNotification *)note {
    self.benchmarking=[NSProcessInfo.processInfo.arguments containsObject:@"--bench"];
    self.testing=self.benchmarking || [NSProcessInfo.processInfo.arguments containsObject:@"--smoke"];
    NSURL *base=NSBundle.mainBundle.bundleURL.URLByDeletingLastPathComponent;
    self.store=self.testing ? [[NSURL fileURLWithPath:NSTemporaryDirectory()] URLByAppendingPathComponent:@"seu-hd-check" isDirectory:YES] : [base URLByAppendingPathComponent:@"九龙湖来信存档" isDirectory:YES];
    [NSFileManager.defaultManager createDirectoryAtURL:self.store withIntermediateDirectories:YES attributes:nil error:NULL];
    self.game=[base URLByAppendingPathComponent:@"九龙湖来信.html"];
    if (![NSFileManager.defaultManager fileExistsAtPath:self.game.path] || ![NSFileManager.defaultManager fileExistsAtPath:[base URLByAppendingPathComponent:@"packs/pbr/steps-00.js"].path]) {
        if (self.testing) exit(4);
        NSAlert *alert=[NSAlert new];
        alert.messageText=@"缺少高清版文件";
        alert.informativeText=@"请把应用、九龙湖来信.html 和 packs 文件夹放回同一个目录。";
        [alert runModal];
        [NSApp terminate:nil];
        return;
    }
    WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
    if(self.testing) cfg.preferences.inactiveSchedulingPolicy=WKInactiveSchedulingPolicyNone;
    cfg.websiteDataStore=[WKWebsiteDataStore nonPersistentDataStore];
    [cfg.userContentController addScriptMessageHandler:self name:@"campus"];
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"hdMaterial"];
    NSData *data=[NSData dataWithContentsOfURL:self.saveURL];
    id object=data && data.length<=65536 ? [NSJSONSerialization JSONObjectWithData:data options:0 error:NULL] : nil;
    NSString *initial=@"null";
    if ([object isKindOfClass:NSDictionary.class]) {
        initial=[[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:object options:0 error:NULL] encoding:NSUTF8StringEncoding];
    }
    NSString *setup=[NSString stringWithFormat:@"window.smokeTest=%@;window.offlineSave=%@;window.offlineAlbum=%@;window.addEventListener('error',e=>window.bootError=e.message);",self.testing?@"true":@"false",initial,ReadHandsetAlbum(self.store)];
    [cfg.userContentController addUserScript:[[WKUserScript alloc] initWithSource:setup injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    NSRect area = NSScreen.mainScreen.visibleFrame;
    NSRect frame=NSMakeRect(0,0,MIN(1440,area.size.width*.89),MIN(900,area.size.height*.85));
    if (self.benchmarking) {
        CGFloat density=NSScreen.mainScreen.backingScaleFactor;
        frame.size=NSMakeSize(1920./density,1080./density);
    }
    self.view=[[WKWebView alloc] initWithFrame:frame configuration:cfg];
    self.view.navigationDelegate=self;
    NSWindowStyleMask style = self.testing ? NSWindowStyleMaskBorderless : NSWindowStyleMaskTitled|NSWindowStyleMaskResizable|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable;
    self.window=[[NSWindow alloc] initWithContentRect:frame styleMask:style backing:NSBackingStoreBuffered defer:NO];
    self.window.title=@"九龙湖来信 · 高精度版";
    self.window.contentMinSize=NSMakeSize(740,480);
    self.window.releasedWhenClosed=NO;
    self.window.contentView=self.view;
    self.window.delegate=self;
    [self.window center];
    [self.window makeFirstResponder:self.view];
    if (self.testing) {
        // WebKit suspends requestAnimationFrame in completely occluded windows.
        // Keep the test drawable while leaving keyboard and pointer focus alone.
        self.window.ignoresMouseEvents=YES;
        self.window.alphaValue=.06;
        self.window.level=NSFloatingWindowLevel;
        self.window.collectionBehavior=NSWindowCollectionBehaviorCanJoinAllSpaces | NSWindowCollectionBehaviorFullScreenAuxiliary;
        [self.window setFrameOrigin:NSMakePoint(NSMaxX(area)-116,NSMinY(area)-frame.size.height+118)];
        self.window.hasShadow=NO;
        [self.window orderFrontRegardless];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (self.benchmarking?200:90)*NSEC_PER_SEC),dispatch_get_main_queue(),^{ NSLog(@"Timeout loading game"); exit(3); });
    } else {
        [self.window makeKeyAndOrderFront:nil];
        [NSApp activateIgnoringOtherApps:YES];
    }
    if (self.testing) NSLog(@"Testing %@ in %@",self.game.path,self.store.path);
    [self.view loadFileURL:self.game allowingReadAccessToURL:base];
}

- (void)probeGame {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC/2),dispatch_get_main_queue(),^{
        NSString *probe=@"window.nativeResult || (window.bootError?{error:window.bootError}:{loading:true,status:[document.visibilityState,document.getElementById('boot')?.textContent||'booted',window.qa?.hd?.stats()?.mb||0,window.qa?.hd?.ready||false,window.nativeStage||'setup',document.getElementById('fps')?.textContent||''].join(' / ')})";
        [self.view evaluateJavaScript:probe completionHandler:^(id r,NSError *error){
            if (!error && [r[@"loading"] boolValue]) {
                static int count=0;
                if(count++%8==0) NSLog(@"Step: %@ visible:%d mask:%lu",r[@"status"],self.window.visible,(unsigned long)self.window.occlusionState);
                [self probeGame]; return;
            }
            NSLog(@"Smoke: %@ %@ drawn:%@",r[@"error"],error,r[@"drawn"]);
            if (r){
                NSData *data=[NSJSONSerialization dataWithJSONObject:r options:NSJSONWritingPrettyPrinted error:NULL];
                NSURL *report=[self.store URLByAppendingPathComponent:self.benchmarking ? @"benchmark.json" : @"startup.json"];
                [data writeToURL:report atomically:YES];
                NSLog(@"Report: %@",report.path);
            }
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC),dispatch_get_main_queue(),^{
                exit(error || ![r[@"drawn"] integerValue] || ![NSFileManager.defaultManager fileExistsAtPath:self.saveURL.path] ? 2 : 0);
            });
        }];
    });
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    if (!self.testing) return;
    NSLog(@"Navigation complete");
    NSURL *url=[NSBundle.mainBundle URLForResource:@"diagnostics" withExtension:@"js"];
    NSString *js=[NSString stringWithContentsOfURL:url encoding:NSUTF8StringEncoding error:NULL];
    NSString *script=[NSString stringWithFormat:@"window.fullBench=%@; %@",self.benchmarking ? @"true":@"false",js];
    [self.view evaluateJavaScript:script completionHandler:^(id result,NSError *error) {
        if(error){NSLog(@"Tests: %@",error);exit(6);}
        [self probeGame];
    }];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app {return YES;}
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)app {
    [self.view evaluateJavaScript:@"window.campusSave?.()" completionHandler:^(id value,NSError *error){
        if (!error && [value isKindOfClass:NSString.class]) [self record:value];
        [app replyToApplicationShouldTerminate:YES];
    }];
    return NSTerminateLater;
}
@end

int main(int argc,const char *argv[]){
    @autoreleasepool{
        NSApplication *app=NSApplication.sharedApplication;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        Campus *delegate=[Campus new];
        app.delegate=delegate;
        NSMenu *menu=[NSMenu new], *file=[NSMenu new];
        NSMenuItem *item=[menu addItemWithTitle:@"九龙湖来信高清版" action:NULL keyEquivalent:@""];
        item.submenu=file;
        [file addItemWithTitle:@"全屏" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
        [file addItemWithTitle:@"关闭" action:@selector(performClose:) keyEquivalent:@"w"];
        [file addItemWithTitle:@"退出九龙湖来信高清版" action:@selector(terminate:) keyEquivalent:@"q"];
        app.mainMenu=menu;
        [app run];
    }
    return 0;
}
