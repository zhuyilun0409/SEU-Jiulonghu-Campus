// A disposable, loopback-only WebKit client for the signed app's QR path.
// It has its own nonpersistent store. It does not attach to Safari.
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
@interface PhoneTest:NSObject <NSApplicationDelegate,WKScriptMessageHandler>
@property WKWebView *web;
@property NSWindow *window;
@property NSString *stage;
@end
@implementation PhoneTest
- (void)userContentController:(WKUserContentController *)c didReceiveScriptMessage:(WKScriptMessage *)m {
  NSDictionary *data=m.body;
  if (![data isKindOfClass:NSDictionary.class])return;
  if(data[@"error"]){NSLog(@"FAIL %@ (%@)",data[@"error"],self.stage);exit(2);}
  if(data[@"stage"]){self.stage=data[@"stage"];NSLog(@"Phone %@",self.stage);}
  if([data[@"ok"] boolValue]){NSLog(@"PASS WebKit, QR, mobile client, chat and exit");exit(0);}
}
- (void)applicationDidFinishLaunching:(NSNotification *)note {
  NSDictionary *env=NSProcessInfo.processInfo.environment;
  NSURL *url=[NSURL URLWithString:env[@"INVITE"]];
  if(![url.host isEqual:@"127.0.0.1"]||![url.scheme isEqual:@"http"]||!url.port||url.user||url.password)exit(2);
  NSString *pin=env[@"PIN"];
  if(pin.length!=4||[pin rangeOfCharacterFromSet:[NSCharacterSet alphanumericCharacterSet].invertedSet].location!=NSNotFound)exit(2);
  WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
  cfg.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
  [cfg.userContentController addScriptMessageHandler:self name:@"qaRoom"];
  NSString *driver=[NSString stringWithContentsOfFile:@"tests/phone-webkit.mjs" encoding:NSUTF8StringEncoding error:nil];
  if(!driver.length)exit(2);
  NSString *payload=[NSString stringWithFormat:@"window.qaPass='%@';%@",pin,driver];
  [cfg.userContentController addUserScript:[[WKUserScript alloc]initWithSource:payload injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
  NSRect frame=NSMakeRect(0,0,390,844);
  self.web=[[WKWebView alloc]initWithFrame:frame configuration:cfg];
  self.web.customUserAgent=@"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  self.window=[[NSWindow alloc]initWithContentRect:frame styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];
  self.window.contentView=self.web;self.window.ignoresMouseEvents=YES;
  self.window.hasShadow=NO;self.window.alphaValue=.06;
  NSRect area=NSScreen.mainScreen.visibleFrame;
  [self.window setFrameOrigin:NSMakePoint(NSMinX(area)-290,NSMinY(area)-736)];
  self.window.level=NSFloatingWindowLevel;
  self.window.collectionBehavior=NSWindowCollectionBehaviorCanJoinAllSpaces|NSWindowCollectionBehaviorFullScreenAuxiliary;
  [self.window orderFrontRegardless];
  [self.web loadRequest:[NSURLRequest requestWithURL:url]];
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW,57*NSEC_PER_SEC),dispatch_get_main_queue(),^{ NSLog(@"Timeout at %@",self.stage);exit(3);});
}
@end
int main(){
  @autoreleasepool{
    NSApplication *app=NSApplication.sharedApplication;
    [app setActivationPolicy:NSApplicationActivationPolicyAccessory];
    PhoneTest *delegate=[PhoneTest new];
    app.delegate=delegate;
    [app run];
  }
  return 0;
}
