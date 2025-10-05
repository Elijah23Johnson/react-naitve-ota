#import "RNRestart.h"
#import <React/RCTBridge.h>

@implementation RNRestart

RCT_EXPORT_MODULE();

RCT_EXPORT_METHOD(Restart)
{
    dispatch_async(dispatch_get_main_queue(), ^{
        exit(0);
    });
}

@end
