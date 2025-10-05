#import "RNReload.h"
#import <React/RCTBridge.h>

@implementation RNReload

RCT_EXPORT_MODULE();

RCT_EXPORT_METHOD(reload)
{
    dispatch_async(dispatch_get_main_queue(), ^{
        [[RCTBridge currentBridge] reload];
    });
}

@end
