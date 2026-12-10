package com.smartautodoctor.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BluetoothSppPlugin.class);
        registerPlugin(BluetoothLePlugin.class);
        registerPlugin(DeviceInfoPlugin.class);
        registerPlugin(PdfSharePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
