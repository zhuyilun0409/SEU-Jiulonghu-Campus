#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import "StudentFiles.h"

@interface Campus : NSObject <NSApplicationDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate, NSWindowDelegate>
@property NSWindow *window;
@property WKWebView *view;
@property NSURL *store;
@property NSURL *base;
@property NSURL *slots;
@property NSURL *game;
@property BOOL testing;
@end

@implementation Campus
- (NSURL *)saveURL {
    return [self.store URLByAppendingPathComponent:@"progress.json"];
}

- (BOOL)record:(NSString *)text {
    return WriteStudentProgress(self.store,text);
}

- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message
                 replyHandler:(void (^)(id, NSString *))reply {
    if (!message.frameInfo.isMainFrame || ![message.body isKindOfClass:NSDictionary.class]) {
        reply(nil,@"无效请求"); return;
    }
    NSDictionary *body=message.body;
    NSString *op=body[@"op"], *key=body[@"id"];
    // Small, device-wide options also work before a student file is selected.
    if ([op isEqual:@"getSettings"] || [op isEqual:@"putSettings"]) {
        NSURL *url=[self.base URLByAppendingPathComponent:@"settings.json"];
        NSFileManager *fm=NSFileManager.defaultManager;
        if ([op isEqual:@"getSettings"]) {
            if (![fm fileExistsAtPath:url.path]) { reply(@"",nil); return; }
            NSData *saved=[NSData dataWithContentsOfURL:url options:NSDataReadingMappedIfSafe error:NULL];
            NSString *text=saved && saved.length<=1024 ? [[NSString alloc] initWithData:saved encoding:NSUTF8StringEncoding] : nil;
            if (!text) { reply(nil,@"设置不可读"); return; }
            reply(text,nil); return;
        }
        NSString *text=body[@"json"];
        NSData *data=[text isKindOfClass:NSString.class] && text.length<=1024 ? [text dataUsingEncoding:NSUTF8StringEncoding] : nil;
        if (!data || data.length>1024 || ![[NSJSONSerialization JSONObjectWithData:data options:0 error:NULL] isKindOfClass:NSDictionary.class] ||
            ![fm createDirectoryAtURL:self.base withIntermediateDirectories:YES attributes:nil error:NULL] ||
            ![data writeToURL:url options:NSDataWritingAtomic error:NULL]) {
            reply(nil,@"设置写入失败"); return;
        }
        reply(@YES,nil); return;
    }
    if ([op isEqual:@"list"]) {
        reply(StudentList(self.base,self.slots),nil); return;
    }
    if ([op isEqual:@"open"] && [key isEqual:@"legacy"]) {
        NSString *old=StudentProgress(self.base);
        if (!old) {reply(nil,@"旧存档不可读"); return;}
        reply(@{@"json":old},nil); return;
    }
    if (!StudentID(key)) { reply(nil,@"无效档案编号"); return; }
    NSURL *dir=[self.slots URLByAppendingPathComponent:key isDirectory:YES];
    if ([op isEqual:@"commit"]) {
        if (![self.store.lastPathComponent isEqual:key] || ![self record:body[@"json"]]) {
            reply(nil,@"存档写入失败"); return;
        }
        reply(@YES,nil); return;
    }
    if ([op isEqual:@"open"]) {
        NSString *text=StudentProgress(dir);
        if (!text) {reply(nil,@"存档不可读"); return;}
        self.store=dir;
        reply(@{@"json":text,@"album":ReadHandsetAlbum(dir)},nil); return;
    }
    if ([op isEqual:@"create"]) {
        NSFileManager *fm=NSFileManager.defaultManager;
        [fm createDirectoryAtURL:self.slots withIntermediateDirectories:YES attributes:nil error:NULL];
        if (![fm createDirectoryAtURL:dir withIntermediateDirectories:NO attributes:nil error:NULL]) {
            reply(nil,@"请确认存档目录可写"); return;
        }
        BOOL copy=[body[@"imported"] boolValue] && [fm fileExistsAtPath:HandsetAlbumURL(self.base).path];
        if ((copy && ![fm copyItemAtURL:HandsetAlbumURL(self.base) toURL:HandsetAlbumURL(dir) error:NULL])
            || !WriteStudentProgress(dir,body[@"json"])) {
            // Only remove the new, uncommitted slot. Never modify the source.
            [fm removeItemAtURL:dir error:NULL];reply(nil,@"新档案写入失败"); return;
        }
        self.store=dir;
        reply(ReadHandsetAlbum(dir),nil); return;
    }
    reply(nil,@"未知存档操作");
}

- (void)notice:(NSString *)text {
    [self.view evaluateJavaScript:[NSString stringWithFormat:@"window.campusNotice?.('%@')",text] completionHandler:nil];
}

- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    if (!message.frameInfo.isMainFrame || ![message.body isKindOfClass:NSDictionary.class]) return;
    if (!self.store) return;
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

- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))reply {
    reply([action.request.URL.path isEqual:self.game.path] ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)applicationDidFinishLaunching:(NSNotification *)note {
    self.testing=[NSProcessInfo.processInfo.arguments containsObject:@"--smoke"];
    NSURL *base=NSBundle.mainBundle.bundleURL.URLByDeletingLastPathComponent;
    self.base=[base URLByAppendingPathComponent:self.testing ? @"test-session" : @"九龙湖来信存档" isDirectory:YES];
    self.slots=[self.base URLByAppendingPathComponent:@"students" isDirectory:YES];
    self.game=[NSBundle.mainBundle URLForResource:@"campus" withExtension:@"html"];
    WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
    if(self.testing) cfg.preferences.inactiveSchedulingPolicy=WKInactiveSchedulingPolicyNone;
    cfg.websiteDataStore=[WKWebsiteDataStore nonPersistentDataStore];
    [cfg.userContentController addScriptMessageHandler:self name:@"campus"];
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"studentFiles"];
    NSString *setup=[NSString stringWithFormat:@"window.smokeTest=%@;window.addEventListener('error',e=>window.bootError=e.message);window.addEventListener('unhandledrejection',e=>window.bootError=String(e.reason));",self.testing?@"true":@"false"];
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
        NSString *probe=@"(()=>{if(!window.qa){let failure=window.bootError||document.querySelector('#boot')?.textContent;return window.bootError||failure?.includes('加载失败')?{error:window.bootError||failure}:{loading:true,step:document.querySelector('#titleScreen')?.shadowRoot?.querySelector('#desk')?.innerText?.slice(-120)||failure}}document.getElementById('shoot').click();document.getElementById('save').click();return {pos:qa.state.pos,drawn:qa.renderer.info.render.triangles,student:qa.state.profile?.name,gender:qa.state.gender,school:qa.state.profile?.schoolId,restored:window.testRestore}})()";
        [self.view evaluateJavaScript:probe completionHandler:^(id r,NSError *error){
            if (!error && [r[@"loading"] boolValue]) {
                static int attempts=0;
                if (++attempts%16==0) NSLog(@"Waiting for game: %@",r[@"step"]);
                [self probeGame]; return;
            }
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
        NSMenu *edit=[NSMenu new];
    NSMenuItem *editing=[menu addItemWithTitle:@"编辑" action:NULL keyEquivalent:@""];
    editing.submenu=edit;
    [edit addItemWithTitle:@"撤销" action:@selector(undo:) keyEquivalent:@"z"];
    [edit addItemWithTitle:@"剪切" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"拷贝" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"粘贴" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"全选" action:@selector(selectAll:) keyEquivalent:@"a"];
    app.mainMenu=menu;
        [app run];
    }
    return 0;
}
