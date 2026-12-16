#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface Campus : NSObject <NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, NSWindowDelegate>
@property NSWindow *window;
@property WKWebView *view;
@property NSURL *store;
@property NSURL *game;
@property BOOL testing;
@end

@implementation Campus
- (NSURL *)saveURL {
    return [self.store URLByAppendingPathComponent:@"progress.json"];
}

- (BOOL)record:(NSString *)text {
    if (![text isKindOfClass:NSString.class] || text.length > 65536) return NO;
    NSData *data = [text dataUsingEncoding:NSUTF8StringEncoding];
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
    } else if ([body[@"type"] isEqual:@"photo"] && [body[@"data"] isKindOfClass:NSString.class]) {
        NSData *photo=[[NSData alloc] initWithBase64EncodedString:body[@"data"] options:0];
        NSString *name=[NSString stringWithFormat:@"九龙湖-%.0f.jpg",NSDate.date.timeIntervalSince1970*1000];
        BOOL ok=[photo writeToURL:[self.store URLByAppendingPathComponent:name] options:NSDataWritingWithoutOverwriting error:NULL];
        [self notice:ok ? @"照片已保存" : @"照片保存失败"];
    }
}

- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))reply {
    reply([action.request.URL.path isEqual:self.game.path] ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)applicationDidFinishLaunching:(NSNotification *)note {
    self.testing=[NSProcessInfo.processInfo.arguments containsObject:@"--smoke"];
    NSURL *base=NSBundle.mainBundle.bundleURL.URLByDeletingLastPathComponent;
    self.store=[base URLByAppendingPathComponent:self.testing ? @"test-session" : @"九龙湖来信存档" isDirectory:YES];
    [NSFileManager.defaultManager createDirectoryAtURL:self.store withIntermediateDirectories:YES attributes:nil error:NULL];
    self.game=[NSBundle.mainBundle URLForResource:@"campus" withExtension:@"html"];
    WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
    if(self.testing) cfg.preferences.inactiveSchedulingPolicy=WKInactiveSchedulingPolicyNone;
    cfg.websiteDataStore=[WKWebsiteDataStore nonPersistentDataStore];
    [cfg.userContentController addScriptMessageHandler:self name:@"campus"];
    NSData *data=[NSData dataWithContentsOfURL:self.saveURL];
    id object=data && data.length<=65536 ? [NSJSONSerialization JSONObjectWithData:data options:0 error:NULL] : nil;
    NSString *initial=@"null";
    if ([object isKindOfClass:NSDictionary.class]) {
        initial=[[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:object options:0 error:NULL] encoding:NSUTF8StringEncoding];
    }
    NSString *setup=[NSString stringWithFormat:@"window.smokeTest=%@;window.offlineSave=%@;window.addEventListener('error',e=>window.bootError=e.message);",self.testing?@"true":@"false",initial];
    [cfg.userContentController addUserScript:[[WKUserScript alloc] initWithSource:setup injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    NSRect area = NSScreen.mainScreen.visibleFrame;
    NSRect frame=NSMakeRect(0,0,MIN(1440,area.size.width*.89),MIN(900,area.size.height*.85));
    self.view=[[WKWebView alloc] initWithFrame:frame configuration:cfg];
    self.view.navigationDelegate=self;
    self.window=[[NSWindow alloc] initWithContentRect:frame styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskResizable|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
    self.window.title=@"九龙湖来信";
    self.window.contentMinSize=NSMakeSize(740,480);
    self.window.releasedWhenClosed=NO;
    self.window.contentView=self.view;
    self.window.delegate=self;
    [self.window center];
    [self.window makeFirstResponder:self.view];
    if (self.testing) {
        [self.window orderBack:nil];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 90*NSEC_PER_SEC),dispatch_get_main_queue(),^{ NSLog(@"Timeout loading game"); exit(3); });
    } else {
        [self.window makeKeyAndOrderFront:nil];
        [NSApp activateIgnoringOtherApps:YES];
    }
    [self.view loadFileURL:self.game allowingReadAccessToURL:self.game];
}

- (void)probeGame {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC/2),dispatch_get_main_queue(),^{
        NSString *probe=@"(()=>{if(!window.qa){let failure=window.bootError||document.querySelector('#boot')?.textContent;return window.bootError||failure?.includes('加载失败')?{error:failure}:{loading:true}}document.getElementById('shoot').click();document.getElementById('save').click();return {pos:qa.state.pos,drawn:qa.renderer.info.render.triangles,restored:!!window.offlineSave}})()";
        [self.view evaluateJavaScript:probe completionHandler:^(id r,NSError *error){
            if (!error && [r[@"loading"] boolValue]) { [self probeGame]; return; }
            NSLog(@"Smoke: %@ %@",r,error);
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC),dispatch_get_main_queue(),^{
                exit(error || ![r[@"drawn"] integerValue] || ![NSFileManager.defaultManager fileExistsAtPath:self.saveURL.path] ? 2 : 0);
            });
        }];
    });
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    if (self.testing) [self probeGame];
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
        NSMenuItem *item=[menu addItemWithTitle:@"九龙湖来信" action:NULL keyEquivalent:@""];
        item.submenu=file;
        [file addItemWithTitle:@"全屏" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
        [file addItemWithTitle:@"关闭" action:@selector(performClose:) keyEquivalent:@"w"];
        [file addItemWithTitle:@"退出九龙湖来信" action:@selector(terminate:) keyEquivalent:@"q"];
        app.mainMenu=menu;
        [app run];
    }
    return 0;
}
