#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import "StudentFiles.h"
#import "LocalRoom.h"

@interface Campus : NSObject <NSApplicationDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate, NSWindowDelegate>
@property NSWindow *window;
@property WKWebView *view;
@property NSURL *store;
@property NSURL *base;
@property NSURL *slots;
@property NSURL *game;
@property BOOL testing;
@property BOOL texturing;
@property BOOL benchmarking;
@property BOOL balancedBench;
@property BOOL standardBench;
@property NSURL *pack;
@property CampusRoom *host;
@property BOOL roomTest;
@property BOOL peerTest;
@property BOOL phonePeer;
@property BOOL publicPeer;
@property BOOL sentInvite;
@property BOOL resizingFullScreen;
@end

@implementation Campus
- (NSURL *)saveURL {
    return [self.store URLByAppendingPathComponent:@"progress.json"];
}

- (BOOL)record:(NSString *)text {
    return WriteStudentProgress(self.store,text);
}

// Pass the payload directly without compiling or caching 336 JS source files.
// Only our main frame can request a strict, flat filename from the material bank.
- (void)material:(WKScriptMessage *)message replyHandler:(void (^)(id, NSString *))reply {
    NSString *key=message.body;
    if (!message.frameInfo.isMainFrame || ![message.name isEqual:@"hdMaterial"] || ![key isKindOfClass:NSString.class] || key.length>23 ||
        [key rangeOfString:@"\\A[a-z]{1,16}-[01][0-6]\\z" options:NSRegularExpressionSearch].location==NSNotFound) {
        reply(nil,@"无效材质请求");return;
    }
    NSURL *folder=self.pack;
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

- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message
                 replyHandler:(void (^)(id, NSString *))reply {
    if ([message.name isEqual:@"campusWindow"]) {
        NSURL *source=message.frameInfo.request.URL;
        if (!message.frameInfo.isMainFrame || !source.isFileURL || ![source.path isEqual:self.game.path]) {
            reply(nil,@"无效窗口请求");return;
        }
        if ([message.body isEqual:@"state"]) {
            reply(@((self.window.styleMask & NSWindowStyleMaskFullScreen)!=0),nil);return;
        }
        if (![message.body isEqual:@"toggle"] || self.testing) {
            reply(nil,@"当前窗口不支持全屏");return;
        }
        if (!self.resizingFullScreen) [self.window toggleFullScreen:nil];
        reply(@YES,nil);return;
    }
    if ([message.name isEqual:@"courseSite"]) {
        // The school sign-in stays in the system browser. The page cannot
        // provide an arbitrary URL or send credentials through this bridge.
        NSURL *source=message.frameInfo.request.URL;
        if (!message.frameInfo.isMainFrame || !source.isFileURL || ![source.path isEqual:self.game.path] ||
            ![message.body isEqual:@"open"]) { reply(@NO,nil);return; }
        reply(@([NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"https://cvs.seu.edu.cn/"]]),nil);
        return;
    }
    if ([message.name isEqual:@"roomHost"]) {
        if (!message.frameInfo.isMainFrame || !message.frameInfo.request.URL.isFileURL || ![message.frameInfo.request.URL.path isEqual:self.game.path]) {
            reply(nil,@"无效请求");return;
        }
        if ([message.body isEqual:@"start"] || [message.body isEqual:@"startPhone"]) {
            [self.host startLocalOnly:self.testing phone:[message.body isEqual:@"startPhone"] reply:reply];
        }
        else if ([message.body isKindOfClass:NSDictionary.class] && [message.body[@"op"] isEqual:@"qr"]){
            NSString *image=[self.host qr:message.body[@"url"]];
            if (self.phonePeer && image) {
                NSData *png=[[NSData alloc] initWithBase64EncodedString:[[image componentsSeparatedByString:@","] lastObject] options:0];
                CIDetector *reader=[CIDetector detectorOfType:CIDetectorTypeQRCode context:nil options:@{CIDetectorAccuracy:CIDetectorAccuracyHigh}];
                CIQRCodeFeature *code=(CIQRCodeFeature *)[reader featuresInImage:[CIImage imageWithData:png]].firstObject;
                if (![code.messageString isEqual:message.body[@"url"]]){ NSLog(@"QR decode mismatch"); exit(2); }
            }
            reply(image,image?nil:@"暂时无法生成邀请，请重新打开房间");
        }
        else if ([message.body isEqual:@"stop"]) { [self.host stop];reply(@YES,nil); }
        else reply(nil,@"无效房间请求");
        return;
    }
    if ([message.name isEqual:@"hdMaterial"]) { [self material:message replyHandler:reply]; return; }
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
    NSDictionary *body=message.body;
    if ([body[@"type"] isEqual:@"roomPhoto"] && [body[@"data"] isKindOfClass:NSString.class]) {
        NSURL *dir=[self.base URLByAppendingPathComponent:@"联机照片" isDirectory:YES];
        NSData *photo=[[NSData alloc] initWithBase64EncodedString:body[@"data"] options:0];
        NSString *name=[NSString stringWithFormat:@"九龙湖-%.0f.jpg",NSDate.date.timeIntervalSince1970*1000];
        BOOL ok=photo.length>0 && photo.length<32000000 &&
            [NSFileManager.defaultManager createDirectoryAtURL:dir withIntermediateDirectories:YES attributes:nil error:NULL] &&
            [photo writeToURL:[dir URLByAppendingPathComponent:name] options:NSDataWritingWithoutOverwriting error:NULL];
        [self notice:ok?@"已保存到联机照片":@"照片保存失败"];return;
    }
    if (!self.store) return;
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

- (void)webView:(WKWebView *)view didStartProvisionalNavigation:(WKNavigation *)navigation {
    // A return to the title must release the previous student and any LAN host.
    self.store=nil;
    [self.host stop];
}

- (void)webViewWebContentProcessDidTerminate:(WKWebView *)view {
    [self.host stop];
    self.store=nil;
    [view reload];
}

- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))reply {
    reply([action.request.URL.path isEqual:self.game.path] ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)applicationDidFinishLaunching:(NSNotification *)note {
    self.benchmarking=[NSProcessInfo.processInfo.arguments containsObject:@"--bench"];
    self.standardBench=self.benchmarking && [NSProcessInfo.processInfo.arguments containsObject:@"--standard"];
    self.balancedBench=self.standardBench || (self.benchmarking && [NSProcessInfo.processInfo.arguments containsObject:@"--balanced"]);
    self.texturing=self.benchmarking || [NSProcessInfo.processInfo.arguments containsObject:@"--textures"];
    self.host=CampusRoom.new;
    self.peerTest=[NSProcessInfo.processInfo.arguments containsObject:@"--test-peer"];
    self.phonePeer=self.peerTest && [NSProcessInfo.processInfo.arguments containsObject:@"--test-phone"];
    self.publicPeer=self.peerTest && [NSProcessInfo.processInfo.arguments containsObject:@"--test-public"];
    self.roomTest=self.peerTest || [NSProcessInfo.processInfo.arguments containsObject:@"--test-room"];
    self.testing=self.texturing || self.roomTest || [NSProcessInfo.processInfo.arguments containsObject:@"--smoke"];
    NSURL *base=NSBundle.mainBundle.bundleURL.URLByDeletingLastPathComponent;
    self.pack=[base URLByAppendingPathComponent:@"packs/pbr" isDirectory:YES];
    BOOL installed=[NSFileManager.defaultManager fileExistsAtPath:[self.pack URLByAppendingPathComponent:@"steps-00.js"].path];
    self.base=[base URLByAppendingPathComponent:self.testing ? @"test-session" : @"九龙湖来信存档" isDirectory:YES];
    self.slots=[self.base URLByAppendingPathComponent:@"students" isDirectory:YES];
    self.game=[NSBundle.mainBundle URLForResource:@"campus" withExtension:@"html"];
    WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
    if(self.testing) cfg.preferences.inactiveSchedulingPolicy=WKInactiveSchedulingPolicyNone;
    cfg.websiteDataStore=[WKWebsiteDataStore nonPersistentDataStore];
    [cfg.userContentController addScriptMessageHandler:self name:@"campus"];
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"studentFiles"];
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"courseSite"];
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"campusWindow"];
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"hdMaterial"];
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"roomHost"];
    NSString *setup=[NSString stringWithFormat:@"window.roomTest=%@;window.materialPack=%@;window.smokeTest=%@;window.addEventListener('error',e=>window.bootError=e.message);window.addEventListener('unhandledrejection',e=>window.bootError=String(e.reason));",self.roomTest?@"true":@"false",installed?@"true":@"false",self.testing?@"true":@"false"];
    if (self.peerTest) {
        if(self.phonePeer) setup=[setup stringByAppendingString:@"window.phoneRoomTest=true;"];
        if(self.publicPeer) setup=[setup stringByAppendingString:@"window.publicRoomTest=true;"];
        NSString *pin=NSProcessInfo.processInfo.environment[@"CAMPUS_TEST_PIN"];
        if(pin.length==4 && [pin rangeOfCharacterFromSet:[NSCharacterSet characterSetWithCharactersInString:@"0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"].invertedSet].location==NSNotFound)
            setup=[setup stringByAppendingFormat:@"window.roomPasswordTest='%@';",pin];
    }
    [cfg.userContentController addUserScript:[[WKUserScript alloc] initWithSource:setup injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    NSRect area = NSScreen.mainScreen.visibleFrame;
    NSRect frame=NSMakeRect(0,0,MIN(1440,area.size.width*.89),MIN(900,area.size.height*.85));
    if (self.benchmarking) {
        CGFloat density=NSScreen.mainScreen.backingScaleFactor;
        frame.size=self.balancedBench ? NSMakeSize(960.,600.) : NSMakeSize(1920./density,1080./density);
    }
    self.view=[[WKWebView alloc] initWithFrame:frame configuration:cfg];
    self.view.navigationDelegate=self;
    self.window=[[NSWindow alloc] initWithContentRect:frame styleMask:self.testing?NSWindowStyleMaskBorderless:NSWindowStyleMaskTitled|NSWindowStyleMaskResizable|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
    self.window.title=@"九龙湖来信";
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
        self.window.collectionBehavior=NSWindowCollectionBehaviorFullScreenPrimary;
        [self.window makeKeyAndOrderFront:nil];
        [NSApp activateIgnoringOtherApps:YES];
    }
    [self.view loadFileURL:self.game allowingReadAccessToURL:self.game];
}

- (void)probeGame {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC/2),dispatch_get_main_queue(),^{
        NSString *probe=@"(()=>{if(!window.qa){let failure=window.bootError||document.querySelector('#boot')?.textContent;return window.bootError||failure?.includes('加载失败')?{error:window.bootError||failure}:{loading:true,step:document.querySelector('#titleScreen')?.shadowRoot?.querySelector('#desk')?.innerText?.slice(-120)||failure}}document.getElementById('shoot').click();document.getElementById('save').click();return {pos:qa.state.pos,drawn:qa.renderer.info.render.triangles,student:qa.state.profile?.name,gender:qa.state.gender,school:qa.state.profile?.schoolId,restored:window.testRestore}})()";
        if (self.roomTest) probe=@"(()=>{if(window.bootError)return {error:window.bootError}; const tip=document.getElementById('titleScreen')?.shadowRoot?.getElementById('roomProblem')?.innerText; if(tip)return {error:tip};if(!window.qa)return {loading:true,step:document.getElementById('boot')?.innerText||'lobby'};const online=qa.online;return {drawn:qa.renderer.info.render.triangles,connected:online?.room.connected,ephemeral:window.campusSave()===null,local:online?.room.url.startsWith('ws://127.0.0.1:')}})()";
        if (self.peerTest) probe=[NSString stringWithFormat:@"(()=>{const r=%@;if(!r?.connected)return r;const o=qa.online,by=id=>document.getElementById(id); if(window.phoneRoomTest&&!window.qaPhoneURL){if(!by('phoneShare'))return {error:'no QR'};if(!by('phoneSheet').open){o.open();by('phoneShare').click();return {loading:true,step:'request QR'}} if(!by('phoneImage').naturalWidth||by('phoneImage').hidden)return {loading:true,step:by('scanWait').textContent};window.qaPhoneURL=by('phoneText').value;by('phoneHide').click();by('roomChat').close()} const h=document.getElementById('roomHistory').innerText||document.getElementById('roomHistory').textContent; if(h.includes('客户端已收到'))return r; const friend=[...o.tracks.values()][0]; if(friend?.root.visible && h.includes('北门集合')&&!window.qaReplied){window.qaReplied=o.room.send({t:'say',text:'已到北门'})}return {loading:true,step:'pair',invite:window.qaPhoneURL||o.room.invite}})()",probe];
        if (self.texturing) probe=@"window.nativeResult || (window.bootError?{error:window.bootError}:{loading:true,step:window.nativeStage||'boot'})";
        [self.view evaluateJavaScript:probe completionHandler:^(id r,NSError *error){
            if (!error && [r[@"loading"] boolValue]) {
                if(self.peerTest && !self.sentInvite && [r[@"invite"] hasPrefix:(self.phonePeer?@"http://127.0.0.1:":self.publicPeer?@"https://":@"ws://127.0.0.1:")]){
                    printf("%s\n",[r[@"invite"] UTF8String]);
                    fflush(stdout);self.sentInvite=YES;
                }
                static int attempts=0;
                if (++attempts%16==0) NSLog(@"Waiting for game: %@",r[@"step"]);
                [self probeGame]; return;
            }
            if(self.roomTest) {
                BOOL valid=!error && [r[@"connected"] boolValue] && [r[@"ephemeral"] boolValue] && ([r[@"local"] boolValue]!=self.publicPeer) && [r[@"drawn"] integerValue]>0 && !self.store;
                if (self.peerTest) valid=valid && self.sentInvite;
                NSLog(@"Room: %@ %@",r,error);
                [self.host stop];exit(valid?0:2);
            }
            if (self.texturing && r) {
                NSURL *report=[self.base URLByAppendingPathComponent:self.benchmarking ? @"benchmark.json" : @"textures.json"];
                NSData *data=[NSJSONSerialization dataWithJSONObject:r options:NSJSONWritingPrettyPrinted error:NULL];
                [data writeToURL:report atomically:YES];
                NSLog(@"Textures: %@ %@ drawn:%@",r[@"error"],error,r[@"drawn"]);
            } else NSLog(@"Smoke: %@ %@",r,error);
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC),dispatch_get_main_queue(),^{
                exit(error || ![r[@"drawn"] integerValue] || ![NSFileManager.defaultManager fileExistsAtPath:self.saveURL.path] ? 2 : 0);
            });
        }];
    });
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    if (!self.testing) return;
    if (!self.texturing) { [self probeGame]; return; }
    NSURL *url=[NSBundle.mainBundle URLForResource:@"diagnostics" withExtension:@"js"];
    NSString *js=[NSString stringWithContentsOfURL:url encoding:NSUTF8StringEncoding error:NULL];
    NSString *script=[NSString stringWithFormat:@"window.fullBench=%@;window.balancedBench=%@;window.standardBench=%@; %@",self.benchmarking ? @"true":@"false",self.balancedBench?@"true":@"false",self.standardBench?@"true":@"false",js];
    [self.view evaluateJavaScript:script completionHandler:^(id result,NSError *error) {
        if(error){NSLog(@"Tests: %@",error);exit(6);}
        [self probeGame];
    }];
}

// Keep the game controls in sync even when the transition came from
// the green traffic light, the Window menu or a system shortcut.
- (void)syncFullScreen {
    self.resizingFullScreen=NO;
    BOOL full=(self.window.styleMask & NSWindowStyleMaskFullScreen)!=0;
    NSString *script=[NSString stringWithFormat:@"window.dispatchEvent(new CustomEvent('campus-fullscreen',{detail:%@}))",full?@"true":@"false"];
    [self.view evaluateJavaScript:script completionHandler:nil];
}
- (void)windowWillEnterFullScreen:(NSNotification *)note { self.resizingFullScreen=YES; }
- (void)windowWillExitFullScreen:(NSNotification *)note { self.resizingFullScreen=YES; }
- (void)windowDidEnterFullScreen:(NSNotification *)note { [self syncFullScreen]; }
- (void)windowDidExitFullScreen:(NSNotification *)note { [self syncFullScreen]; }
- (void)windowDidFailToEnterFullScreen:(NSWindow *)window { [self syncFullScreen]; }
- (void)windowDidFailToExitFullScreen:(NSWindow *)window { [self syncFullScreen]; }

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app {return YES;}
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)app {
    [self.host stop];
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
