package com.reactnativeotaupdate;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import android.os.Process;

public class RNRestartModule extends ReactContextBaseJavaModule {
    
    public RNRestartModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public String getName() {
        return "RNRestart";
    }

    @ReactMethod
    public void Restart() {
        Process.killProcess(Process.myPid());
    }
}
