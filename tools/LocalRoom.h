#import <Foundation/Foundation.h>

// No background installation. The bundled relay is a child of the game,
// launched by an explicit room creation action and tied to the input pipe.
@interface CampusRoom : NSObject
@property NSTask *task;
@property NSPipe *input;
@property BOOL started;
@end

@implementation CampusRoom
- (void)stop {
    if (self.input) [self.input.fileHandleForWriting closeFile];
    self.input=nil;
    NSTask *old=self.task;
    self.task=nil;
    if (old.running) [old terminate];
}

- (void)startLocalOnly:(BOOL)local reply:(void (^)(id, NSString *))reply {
    if (self.task.running) { reply(nil,@"已有本机房间正在运行"); return; }
    NSURL *program=[NSBundle.mainBundle.bundleURL URLByAppendingPathComponent:@"Contents/Helpers/CampusRooms"];
    NSURL *source=[NSBundle.mainBundle URLForResource:@"room" withExtension:@"cjs"];
    if (!source || ![NSFileManager.defaultManager isExecutableFileAtPath:program.path]) {
        reply(nil,@"本机建房组件缺失，可使用其他房间服务器"); return;
    }
    NSPipe *input=NSPipe.pipe, *output=NSPipe.pipe;
    NSTask *task=NSTask.new;
    task.executableURL=program;
    NSMutableArray *args=[@[@"--no-addons",@"--no-global-search-paths",source.path,@"--embedded"] mutableCopy];
    if (!local) [args addObject:@"--lan"];
    task.arguments=args;
    task.environment=@{};
    task.currentDirectoryURL=source.URLByDeletingLastPathComponent;
    task.standardInput=input;
    task.standardOutput=output;
    task.standardError=NSFileHandle.fileHandleWithNullDevice;
    if (![task launchAndReturnError:NULL]) { reply(nil,@"无法启动本机房间服务"); return; }
    self.task=task;self.input=input;self.started=NO;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 8*NSEC_PER_SEC),dispatch_get_main_queue(),^{
        if(self.task==task && !self.started)[self stop];
    });
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        NSMutableData *data=NSMutableData.data;
        while(data.length<2048){
            NSData *chunk=output.fileHandleForReading.availableData;
            if(!chunk.length)break;
            [data appendData:chunk];
            if(((const uint8_t*)data.bytes)[data.length-1]=='\n')break;
        }
        id info=data.length?[NSJSONSerialization JSONObjectWithData:data options:0 error:NULL]:nil;
        dispatch_async(dispatch_get_main_queue(),^{
            if(self.task!=task){reply(nil,@"已取消连接");return;}
            if(![info isKindOfClass:NSDictionary.class] || ![info[@"secret"] isKindOfClass:NSString.class] ||
               ![info[@"invite"] isKindOfClass:NSString.class] || ![info[@"url"] hasPrefix:@"ws://127.0.0.1:"]){
                [self stop];reply(nil,@"房间服务启动失败，请重试");return;
            }
            self.started=YES;
            reply(info,nil);
        });
    });
}
@end
