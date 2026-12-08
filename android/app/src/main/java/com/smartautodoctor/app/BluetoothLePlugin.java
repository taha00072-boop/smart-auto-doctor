package com.smartautodoctor.app;

import android.Manifest;
import android.app.AlertDialog;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Bluetooth Low Energy (GATT) transport for ELM327 BLE adapters, for the installed app.
 *
 * A browser gets BLE through Web Bluetooth. The Android WebView inside this shell does not
 * implement that API at all, so without this plugin a BLE adapter would be unreachable from
 * the installed app while it works fine in Chrome. This plugin opens the same GATT link
 * Web Bluetooth would open, and hands the bytes to the same JavaScript session.
 *
 * It looks for the usual ELM327 BLE pair: service FFE0 with a writable characteristic and a
 * notifying one (FFE1 on nearly every adapter). If that service is missing it falls back to
 * the first service that has both a write and a notify characteristic.
 */
@CapacitorPlugin(
    name = "BluetoothLe",
    permissions = {
        @Permission(alias = "scan", strings = { Manifest.permission.BLUETOOTH_SCAN }),
        @Permission(alias = "connect", strings = { Manifest.permission.BLUETOOTH_CONNECT })
    }
)
public class BluetoothLePlugin extends Plugin {

    private static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private static final UUID ELM_SERVICE = UUID.fromString("0000ffe0-0000-1000-8000-00805f9b34fb");
    private static final UUID ELM_CHAR = UUID.fromString("0000ffe1-0000-1000-8000-00805f9b34fb");
    private static final long SCAN_MS = 8000;
    private static final long CONNECT_MS = 15000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private BluetoothAdapter adapter;
    private BluetoothLeScanner scanner;
    private BluetoothGatt gatt;
    private BluetoothGattCharacteristic tx;
    private BluetoothGattCharacteristic rx;
    private PluginCall connectCall;
    private PluginCall pickCall;
    private final Map<String, BluetoothDevice> found = new LinkedHashMap<>();
    private final Map<String, Integer> strength = new LinkedHashMap<>();

    private BluetoothAdapter bt() {
        if (adapter == null) {
            BluetoothManager m = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
            adapter = m != null ? m.getAdapter() : null;
        }
        return adapter;
    }

    private boolean hasPerms() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true; // before Android 12 no runtime Bluetooth permission exists
        return getPermissionState("scan") == PermissionState.GRANTED && getPermissionState("connect") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void isEnabled(PluginCall call) {
        BluetoothAdapter a = bt();
        JSObject ret = new JSObject();
        ret.put("enabled", a != null && a.isEnabled());
        ret.put("supported", a != null);
        call.resolve(ret);
    }

    /** Scan for BLE adapters, then let the person pick one from a native list. */
    @PluginMethod
    public void pickDevice(PluginCall call) {
        BluetoothAdapter a = bt();
        if (a == null) { call.reject("This phone has no Bluetooth adapter."); return; }
        if (!a.isEnabled()) { call.reject("Bluetooth is switched off on the phone."); return; }
        if (!hasPerms()) {
            requestPermissionForAliases(new String[] { "scan", "connect" }, call, "afterPerms");
            return;
        }
        startScan(call);
    }

    @PermissionCallback
    private void afterPerms(PluginCall call) {
        if (!hasPerms()) { call.reject("Bluetooth permission was refused. Allow nearby devices and try again."); return; }
        startScan(call);
    }

    private void startScan(PluginCall call) {
        pickCall = call;
        found.clear();
        strength.clear();
        BluetoothAdapter a = bt();
        scanner = a.getBluetoothLeScanner();
        if (scanner == null) { call.reject("This phone cannot scan for Bluetooth LE devices."); pickCall = null; return; }
        ScanSettings settings = new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build();
        try {
            scanner.startScan(null, settings, scanCallback);
        } catch (Exception e) {
            call.reject("The scan did not start: " + e.getMessage());
            pickCall = null;
            return;
        }
        handler.postDelayed(this::finishScan, SCAN_MS);
    }

    private final ScanCallback scanCallback = new ScanCallback() {
        @Override
        public void onScanResult(int type, ScanResult result) {
            BluetoothDevice d = result.getDevice();
            if (d == null || d.getAddress() == null) return;
            found.put(d.getAddress(), d);
            strength.put(d.getAddress(), result.getRssi());
        }
    };

    private void stopScan() {
        try { if (scanner != null) scanner.stopScan(scanCallback); } catch (Exception e) { /* scan already stopped */ }
    }

    private void finishScan() {
        stopScan();
        PluginCall call = pickCall;
        pickCall = null;
        if (call == null) return;
        if (found.isEmpty()) { call.reject("No Bluetooth LE adapter was found. Switch the ignition on so the adapter has power, and keep the phone next to it."); return; }
        final List<String> addresses = new ArrayList<>(found.keySet());
        final List<String> labels = new ArrayList<>();
        for (String addr : addresses) {
            BluetoothDevice d = found.get(addr);
            String name = null;
            try { name = d.getName(); } catch (Exception e) { /* needs permission on old builds */ }
            if (name == null || name.trim().isEmpty()) name = "Unknown adapter";
            Integer r = strength.get(addr);
            labels.add(name + "\n" + addr + (r != null ? "  (" + r + " dBm)" : ""));
        }
        getActivity().runOnUiThread(() -> {
            try {
                new AlertDialog.Builder(getActivity())
                    .setTitle("Pick your adapter")
                    .setItems(labels.toArray(new String[0]), (dialog, which) -> {
                        BluetoothDevice d = found.get(addresses.get(which));
                        JSObject ret = new JSObject();
                        ret.put("address", d.getAddress());
                        String nm = null;
                        try { nm = d.getName(); } catch (Exception e) { /* ignore */ }
                        ret.put("name", nm != null ? nm : "");
                        call.resolve(ret);
                    })
                    .setOnCancelListener(dialog -> call.reject("No adapter was chosen."))
                    .show();
            } catch (Exception e) {
                call.reject("The adapter list could not be shown: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void connect(PluginCall call) {
        String address = call.getString("address");
        if (address == null || address.isEmpty()) { call.reject("No adapter address was given."); return; }
        if (!hasPerms()) {
            requestPermissionForAliases(new String[] { "scan", "connect" }, call, "afterConnectPerms");
            return;
        }
        connectTo(call, address);
    }

    @PermissionCallback
    private void afterConnectPerms(PluginCall call) {
        if (!hasPerms()) { call.reject("Bluetooth permission was refused. Allow nearby devices and try again."); return; }
        String address = call.getString("address");
        if (address == null || address.isEmpty()) { call.reject("No adapter address was given."); return; }
        connectTo(call, address);
    }

    private void connectTo(PluginCall call, String address) {
        closeQuietly();
        BluetoothAdapter a = bt();
        if (a == null) { call.reject("This phone has no Bluetooth adapter."); return; }
        BluetoothDevice device;
        try { device = a.getRemoteDevice(address); } catch (Exception e) { call.reject("That adapter address is not valid."); return; }
        connectCall = call;
        try {
            gatt = device.connectGatt(getContext(), false, gattCallback, BluetoothDevice.TRANSPORT_LE);
        } catch (Exception e) {
            connectCall = null;
            call.reject("The connection did not start: " + e.getMessage());
            return;
        }
        handler.postDelayed(() -> {
            if (connectCall == null) return;
            PluginCall pending = connectCall;
            connectCall = null;
            closeQuietly();
            pending.reject("The adapter did not answer in time. Take it out of the socket and put it back, then try again.");
        }, CONNECT_MS);
    }

    private void ready(PluginCall call, String note) {
        JSObject ret = new JSObject();
        ret.put("connected", true);
        ret.put("service", note);
        call.resolve(ret);
    }

    private final BluetoothGattCallback gattCallback = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(BluetoothGatt g, int status, int newState) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                try { g.discoverServices(); } catch (Exception e) { fail("Service discovery did not start: " + e.getMessage()); }
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                notifyListeners("disconnected", new JSObject());
                if (connectCall != null) fail("The adapter dropped the connection before it was ready.");
            }
        }

        @Override
        public void onServicesDiscovered(BluetoothGatt g, int status) {
            if (status != BluetoothGatt.GATT_SUCCESS) { fail("The adapter did not list its services."); return; }
            BluetoothGattService chosen = g.getService(ELM_SERVICE);
            BluetoothGattCharacteristic w = null, n = null;
            if (chosen != null) {
                w = chosen.getCharacteristic(ELM_CHAR);
                n = w;
                if (w == null) {
                    for (BluetoothGattCharacteristic c : chosen.getCharacteristics()) {
                        if (hasProp(c, BluetoothGattCharacteristic.PROPERTY_WRITE) || hasProp(c, BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE)) w = c;
                        if (hasProp(c, BluetoothGattCharacteristic.PROPERTY_NOTIFY) || hasProp(c, BluetoothGattCharacteristic.PROPERTY_INDICATE)) n = c;
                    }
                }
            }
            if (w == null || n == null) {
                for (BluetoothGattService s : g.getServices()) {
                    BluetoothGattCharacteristic cw = null, cn = null;
                    for (BluetoothGattCharacteristic c : s.getCharacteristics()) {
                        if (cw == null && (hasProp(c, BluetoothGattCharacteristic.PROPERTY_WRITE) || hasProp(c, BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE))) cw = c;
                        if (cn == null && (hasProp(c, BluetoothGattCharacteristic.PROPERTY_NOTIFY) || hasProp(c, BluetoothGattCharacteristic.PROPERTY_INDICATE))) cn = c;
                    }
                    if (cw != null && cn != null) { chosen = s; w = cw; n = cn; break; }
                }
            }
            if (w == null || n == null) { fail("This device does not look like an ELM327 adapter: it has no writable channel that reports back."); return; }
            tx = w;
            rx = n;
            try { g.setCharacteristicNotification(rx, true); } catch (Exception e) { fail("The adapter refused to send readings: " + e.getMessage()); return; }
            BluetoothGattDescriptor d = rx.getDescriptor(CCCD);
            if (d != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    g.writeDescriptor(d, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                } else {
                    d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                    g.writeDescriptor(d);
                }
            }
            PluginCall call = connectCall;
            connectCall = null;
            if (call != null) ready(call, chosen != null ? chosen.getUuid().toString() : "");
        }

        @Override
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] value) {
            emit(value);
        }

        @Override
        @SuppressWarnings("deprecation")
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) emit(c.getValue());
        }
    };

    private static boolean hasProp(BluetoothGattCharacteristic c, int prop) {
        return (c.getProperties() & prop) != 0;
    }

    private void emit(byte[] value) {
        if (value == null || value.length == 0) return;
        JSObject ret = new JSObject();
        ret.put("data", new String(value, StandardCharsets.UTF_8));
        notifyListeners("data", ret);
    }

    private void fail(String message) {
        PluginCall call = connectCall;
        connectCall = null;
        closeQuietly();
        if (call != null) call.reject(message);
    }

    @PluginMethod
    public void write(PluginCall call) {
        String data = call.getString("data");
        if (data == null) { call.reject("Nothing to send."); return; }
        if (gatt == null || tx == null) { call.reject("The adapter is not connected."); return; }
        byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                gatt.writeCharacteristic(tx, bytes, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
            } else {
                tx.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
                tx.setValue(bytes);
                gatt.writeCharacteristic(tx);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("The command did not go out: " + e.getMessage());
        }
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        closeQuietly();
        call.resolve();
    }

    private void closeQuietly() {
        BluetoothGatt g = gatt;
        gatt = null;
        tx = null;
        rx = null;
        if (g != null) {
            try { g.disconnect(); } catch (Exception e) { /* already gone */ }
            try { g.close(); } catch (Exception e) { /* already gone */ }
        }
    }

    @Override
    protected void handleOnDestroy() {
        stopScan();
        closeQuietly();
        super.handleOnDestroy();
    }
}
