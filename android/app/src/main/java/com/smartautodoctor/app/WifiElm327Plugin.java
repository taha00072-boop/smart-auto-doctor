package com.smartautodoctor.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.SocketTimeoutException;

/**
 * Wi-Fi transport for ELM327 adapters.
 *
 * These adapters are an access point that loops the CAN bus onto a raw TCP port, 192.168.0.10:35000 by
 * default. No browser can open a raw TCP socket, and the adapter speaks nothing else - it has no HTTP
 * and no WebSocket endpoint - so the socket has to be opened here, the same way BluetoothSpp opens the
 * RFCOMM socket for the classic adapters. Everything above this class is unchanged: the same session,
 * the same commands, the same bytes.
 *
 * A wrong address fails in about five seconds and says what it tried, because a person who typed the
 * wrong address needs to know that, not to watch a spinner. One retry, then the error.
 */
@CapacitorPlugin(name = "WifiElm327")
public class WifiElm327Plugin extends Plugin {

    private static final int CONNECT_TIMEOUT_MS = 5000;
    private static final int PROBE_TIMEOUT_MS = 3000;

    private Socket socket;
    private InputStream input;
    private OutputStream output;
    private Thread reader;
    private volatile boolean reading;

    @PluginMethod
    public void connect(PluginCall call) {
        String host = call.getString("host", "192.168.0.10");
        Integer portArg = call.getInt("port", 35000);
        int port = portArg == null ? 35000 : portArg;
        if (host == null || host.trim().isEmpty()) { call.reject("No adapter address was given.", "bad_args"); return; }

        IOException last = null;
        for (int attempt = 0; attempt < 2; attempt++) {
            try {
                Socket s = new Socket();
                s.connect(new InetSocketAddress(host.trim(), port), CONNECT_TIMEOUT_MS);
                s.setSoTimeout(0);
                socket = s;
                input = s.getInputStream();
                output = s.getOutputStream();
                startReader();
                JSObject ret = new JSObject();
                ret.put("host", host.trim());
                ret.put("port", port);
                call.resolve(ret);
                return;
            } catch (IOException e) {
                last = e;
                closeQuietly();
            }
        }
        String why = last instanceof SocketTimeoutException
            ? "No answer from " + host.trim() + ":" + port + " within five seconds."
            : "Could not reach " + host.trim() + ":" + port + ".";
        call.reject(why + " Check the address on the adapter's own label, and that the phone is joined to the adapter's Wi-Fi network.", "unreachable");
    }

    /**
     * Is the socket still alive? Android may drop it while the app is in the background, so the screen
     * asks rather than assumes: a screen that looks connected and is not is the failure this prevents.
     */
    @PluginMethod
    public void isOpen(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("open", socket != null && socket.isConnected() && !socket.isClosed());
        call.resolve(ret);
    }

    /**
     * Ask the adapter who it is. Used on resume and after connecting: a real reply is the only proof the
     * car is answering, and it distinguishes "socket open" from "adapter talking".
     */
    @PluginMethod
    public void probe(PluginCall call) {
        if (socket == null || output == null) { call.reject("The adapter is not open.", "not_connected"); return; }
        try {
            int previous = socket.getSoTimeout();
            socket.setSoTimeout(PROBE_TIMEOUT_MS);
            output.write("ATI\r".getBytes());
            output.flush();
            byte[] buf = new byte[256];
            int n = input.read(buf);
            socket.setSoTimeout(previous);
            JSObject ret = new JSObject();
            if (n <= 0) { ret.put("ok", false); call.resolve(ret); return; }
            String reply = new String(buf, 0, n).trim();
            ret.put("ok", reply.toUpperCase().contains("ELM") || reply.length() > 0);
            ret.put("reply", reply);
            call.resolve(ret);
        } catch (SocketTimeoutException e) {
            try { socket.setSoTimeout(0); } catch (IOException ignored) { }
            JSObject ret = new JSObject();
            ret.put("ok", false);
            call.resolve(ret);
        } catch (IOException e) {
            call.reject("The adapter stopped answering. Unplug it and plug it back in.", "io");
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
        try { if (input != null) input.close(); } catch (IOException ignored) { }
        try { if (output != null) output.close(); } catch (IOException ignored) { }
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
        input = null; output = null; socket = null;
    }
}
