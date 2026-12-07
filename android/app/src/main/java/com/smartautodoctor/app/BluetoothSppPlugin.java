package com.smartautodoctor.app;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.os.Build;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Set;
import java.util.UUID;

/**
 * Bluetooth Classic (SPP) transport for ELM327 adapters.
 * A browser cannot open a classic Bluetooth socket, which is why the cheap blue adapters only work
 * inside an installed app. This plugin is the only native code the app needs: it opens the RFCOMM
 * socket, reads bytes and hands them to the same JavaScript session the BLE and USB paths use.
 *
 * The well-known SPP UUID below is what ELM327 classic adapters listen on.
 */
@CapacitorPlugin(
    name = "BluetoothSpp",
    permissions = {
        @Permission(alias = "connect", strings = { Manifest.permission.BLUETOOTH_CONNECT }),
        @Permission(alias = "scan", strings = { Manifest.permission.BLUETOOTH_SCAN })
    }
)
public class BluetoothSppPlugin extends Plugin {

    private static final UUID SPP_UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");

    private BluetoothSocket socket;
    private InputStream input;
    private OutputStream output;
    private Thread reader;
    private volatile boolean reading;

    @PluginMethod
    public void isEnabled(PluginCall call) {
        BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
        JSObject ret = new JSObject();
        ret.put("enabled", adapter != null && adapter.isEnabled());
        ret.put("supported", adapter != null);
        call.resolve(ret);
    }

    /** The paired devices the phone already knows. Pairing itself happens in the system settings. */
    @PluginMethod
    public void listDevices(PluginCall call) {
        BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
        JSArray devices = new JSArray();
        if (adapter != null) {
            try {
                Set<BluetoothDevice> bonded = adapter.getBondedDevices();
                if (bonded != null) {
                    for (BluetoothDevice d : bonded) {
                        JSObject o = new JSObject();
                        o.put("name", d.getName() == null ? "" : d.getName());
                        o.put("address", d.getAddress());
                        devices.put(o);
                    }
                }
            } catch (SecurityException e) {
                call.reject("Bluetooth permission was refused. Allow it in the phone settings.", "permission");
                return;
            }
        }
        JSObject ret = new JSObject();
        ret.put("devices", devices);
        call.resolve(ret);
    }

    /** Picks the adapter: the only paired device that looks like an OBD adapter, or the first one. */
    @PluginMethod
    public void pickDevice(PluginCall call) {
        BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
        if (adapter == null) { call.reject("This phone has no Bluetooth.", "unsupported"); return; }
        BluetoothDevice chosen = null;
        try {
            Set<BluetoothDevice> bonded = adapter.getBondedDevices();
            if (bonded != null) {
                for (BluetoothDevice d : bonded) {
                    String n = (d.getName() == null ? "" : d.getName()).toLowerCase();
                    if (n.contains("obd") || n.contains("elm") || n.contains("vlink") || n.contains("vgate") || n.contains("icar")) { chosen = d; break; }
                }
                if (chosen == null && !bonded.isEmpty()) chosen = bonded.iterator().next();
            }
        } catch (SecurityException e) {
            call.reject("Bluetooth permission was refused. Allow it in the phone settings.", "permission");
            return;
        }
        if (chosen == null) { call.reject("No paired adapter found. Pair the adapter in the phone's Bluetooth settings first.", "not_paired"); return; }
        JSObject ret = new JSObject();
        try { ret.put("name", chosen.getName() == null ? "" : chosen.getName()); } catch (SecurityException e) { ret.put("name", ""); }
        ret.put("address", chosen.getAddress());
        call.resolve(ret);
    }

    @PluginMethod
    public void connect(PluginCall call) {
        String address = call.getString("address");
        if (address == null) { call.reject("No adapter address was given.", "bad_args"); return; }
        BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
        if (adapter == null) { call.reject("This phone has no Bluetooth.", "unsupported"); return; }
        try {
            BluetoothDevice device = adapter.getRemoteDevice(address);
            adapter.cancelDiscovery();
            socket = device.createRfcommSocketToServiceRecord(SPP_UUID);
            socket.connect();
            input = socket.getInputStream();
            output = socket.getOutputStream();
            startReader();
            call.resolve();
        } catch (SecurityException e) {
            call.reject("Bluetooth permission was refused. Allow it in the phone settings.", "permission");
        } catch (IOException e) {
            closeQuietly();
            call.reject("Could not open the adapter. Check it is plugged in, the ignition is on, and the adapter is paired.", "io");
        }
    }

    private void startReader() {
        reading = true;
        reader = new Thread(new Runnable() {
            @Override public void run() {
                byte[] buf = new byte[1024];
                while (reading) {
                    try {
                        int n = input.read(buf);
                        if (n < 0) break;
                        JSObject ev = new JSObject();
                        ev.put("data", new String(buf, 0, n));
                        notifyListeners("data", ev);
                    } catch (IOException e) {
                        break;
                    }
                }
                if (reading) notifyListeners("disconnected", new JSObject());
                reading = false;
            }
        });
        reader.setDaemon(true);
        reader.start();
    }

    @PluginMethod
    public void write(PluginCall call) {
        String data = call.getString("data");
        if (data == null || output == null) { call.reject("The adapter is not open.", "not_connected"); return; }
        try {
            output.write(data.getBytes());
            output.flush();
            call.resolve();
        } catch (IOException e) {
            call.reject("The adapter stopped answering. Unplug it and plug it back in.", "io");
        }
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        closeQuietly();
        call.resolve();
    }

    private void closeQuietly() {
        reading = false;
        try { if (input != null) input.close(); } catch (IOException ignored) {}
        try { if (output != null) output.close(); } catch (IOException ignored) {}
        try { if (socket != null) socket.close(); } catch (IOException ignored) {}
        input = null; output = null; socket = null;
    }
}
