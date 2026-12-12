package com.smartautodoctor.app;

import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BluetoothSppPlugin.class);
        registerPlugin(BluetoothLePlugin.class);
        registerPlugin(DeviceInfoPlugin.class);
        registerPlugin(SpeechPlugin.class);
        registerPlugin(WifiElm327Plugin.class);
        super.onCreate(savedInstanceState);
    }

    /* The system back button walks back through the app one screen at a time, and closes the app
       only from the home screen. The web app keeps that trail (js/backnav.js); this asks it, and
       closes the app only when the answer is that there is nothing left behind. Asking the web
       app keeps one press to exactly one step: the native side never also moves. */
    @Override
    public void onBackPressed() {
        WebView web = (bridge != null) ? bridge.getWebView() : null;
        if (web == null) {
            exitApp();
            return;
        }
        web.evaluateJavascript(
            "(function(){try{return (window.SAD && SAD.hardwareBack) ? SAD.hardwareBack() : 'exit';}catch(e){return 'exit';}})()",
            value -> {
                if (value == null || !value.contains("handled")) exitApp();
            });
    }

    private void exitApp() {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                MainActivity.super.onBackPressed();
            }
        });
    }
}
