#import <Foundation/Foundation.h>

// WKWebView uses a non-persistent store. Six recent photos, one per class
// meeting, eight cat portraits and a group pin live outside the progress file.
static NSURL *HandsetAlbumURL(NSURL *folder) {
    return [folder URLByAppendingPathComponent:@"campus-album.json"];
}

static BOOL ValidHandsetAlbum(id records) {
    if (![records isKindOfClass:NSArray.class] || [records count] > 23) return NO;
    for (id item in records) {
        if (![item isKindOfClass:NSDictionary.class] || [item count] != 2) return NO;
        NSString *url=item[@"url"], *caption=item[@"caption"];
        if (![url isKindOfClass:NSString.class] || ![url hasPrefix:@"data:image/jpeg;base64,"] ||
            url.length >= 180000 || ![caption isKindOfClass:NSString.class] || caption.length > 128) return NO;
    }
    return YES;
}

static BOOL WriteHandsetAlbum(NSURL *folder, id records) {
    if (!ValidHandsetAlbum(records)) return NO;
    NSData *data=[NSJSONSerialization dataWithJSONObject:records options:0 error:NULL];
    return data && data.length < 4300000 &&
        [data writeToURL:HandsetAlbumURL(folder) options:NSDataWritingAtomic error:NULL];
}

static NSString *ReadHandsetAlbum(NSURL *folder) {
    NSData *data=[NSData dataWithContentsOfURL:HandsetAlbumURL(folder)];
    if (!data || data.length >= 4300000) return @"[]";
    id records=[NSJSONSerialization JSONObjectWithData:data options:0 error:NULL];
    if (!ValidHandsetAlbum(records)) return @"[]";
    return [[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:records options:0 error:NULL] encoding:NSUTF8StringEncoding];
}
