#import <Foundation/Foundation.h>
#import <CoreImage/CoreImage.h>

// No background installation. The bundled relay is a child of the game,
// launched by an explicit room creation action and tied to the input pipe.
@interface CampusRoom : NSObject
@property NSTask *task;
@property NSPipe *input;
@property BOOL started;
@property NSArray<NSString *> *phoneLinks;
@end

@implementation CampusRoom
- (void)stop {
    self.phoneLinks=nil;
    if (self.input) [self.input.fileHandleForWriting closeFile];
    self.input=nil;
    NSTask *old=self.task;
    self.task=nil;
    if (old.running) [old terminate];
}

- (NSString *)qr:(id)text {
    if (!self.task.running || ![text isKindOfClass:NSString.class] || [text length]>150) return nil;
    NSArray<NSString *> *parts=[text componentsSeparatedByString:@"#"];
    if (parts.count!=2 || ![self.phoneLinks containsObject:parts[0]] || parts[1].length!=11 ||
        [parts[1] characterAtIndex:5]!='-' ||
        [parts[1] rangeOfCharacterFromSet:[NSCharacterSet characterSetWithCharactersInString:@"ABCDEFGHJKLMNPQRSTUVWXYZ23456789-"].invertedSet].location!=NSNotFound) return nil;
    CIFilter *filter=[CIFilter filterWithName:@"CIQRCodeGenerator"];
    [filter setValue:[text dataUsingEncoding:NSUTF8StringEncoding] forKey:@"inputMessage"];
    [filter setValue:@"M" forKey:@"inputCorrectionLevel"];
    CIImage *qr=[filter.outputImage imageByApplyingTransform:CGAffineTransformMakeScale(8,8)];
    if (!qr) return nil;
    CIImage *white=[CIImage imageWithColor:[CIColor colorWithRed:1 green:1 blue:1]];
    CIImage *canvas=[[qr imageByCompositingOverImage:white] imageByCroppingToRect:CGRectInset(qr.extent,-36,-36)];
    CIContext *ctx=[CIContext context];
    CGImageRef img=[ctx createCGImage:canvas fromRect:canvas.extent];
    if (!img) return nil;
    NSBitmapImageRep *rep=[[NSBitmapImageRep alloc] initWithCGImage:img];
    CGImageRelease(img);
    NSData *data=[rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
    if (!data) return nil;
    return [@"data:image/png;base64," stringByAppendingString:[data base64EncodedStringWithOptions:0]];
}

- (void)startLocalOnly:(BOOL)local phone:(BOOL)phone reply:(void (^)(id, NSString *))reply {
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
    if (phone) [args addObject:@"--phone"];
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
            self.phoneLinks=phone&&[info[@"phones"] isKindOfClass:NSArray.class]?info[@"phones"]:@[];
            self.started=YES;
            reply(info,nil);
        });
    });
}
@end
