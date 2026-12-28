#import "HandsetPhotos.h"

// A long-running campus save can now contain both replay and activity data.
// Keep the same bounded JSON format. Photos remain in a separate album.

// Per-student storage for the offline game. Read the original single save in
// place and copy its album only when the student actually opens that entry.
static BOOL StudentID(NSString *value) {
    if (![value isKindOfClass:NSString.class] || value.length!=36) return NO;
    NSUUID *identifier=[[NSUUID alloc] initWithUUIDString:value];
    return identifier && [identifier.UUIDString.lowercaseString isEqual:value];
}

static NSString *StudentProgress(NSURL *dir) {
    NSData *data=[NSData dataWithContentsOfURL:[dir URLByAppendingPathComponent:@"progress.json"]];
    if (!data || data.length > (512 * 1024)) return nil;
    return [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
}

static BOOL WriteStudentProgress(NSURL *dir, NSString *json) {
    if (!dir || ![json isKindOfClass:NSString.class] || json.length>(512 * 1024)) return NO;
    NSData *data=[json dataUsingEncoding:NSUTF8StringEncoding];
    if (!data || data.length>(512 * 1024)) return NO;
    id s=[NSJSONSerialization JSONObjectWithData:data options:0 error:NULL];
    if (![s isKindOfClass:NSDictionary.class] || ![s[@"pos"] isKindOfClass:NSArray.class] ||
        ![s[@"profile"] isKindOfClass:NSDictionary.class] ||
        ![s[@"profile"][@"id"] isEqual:dir.lastPathComponent]) return NO;
    return [data writeToURL:[dir URLByAppendingPathComponent:@"progress.json"] options:NSDataWritingAtomic error:NULL];
}

static NSArray *StudentList(NSURL *base, NSURL *slots) {
    NSFileManager *fm=NSFileManager.defaultManager;
    NSMutableArray *rows=[NSMutableArray array];
    if ([fm fileExistsAtPath:[base URLByAppendingPathComponent:@"progress.json"].path])
        [rows addObject:@{@"id":@"legacy",@"json":StudentProgress(base)?:@""}];
    for (NSURL *url in [fm contentsOfDirectoryAtURL:slots includingPropertiesForKeys:nil options:0 error:NULL]) {
        NSString *key=url.lastPathComponent;
        if (StudentID(key))
            [rows addObject:@{@"id":key,@"json":StudentProgress(url)?:@""}];
    }
    return rows;
}
