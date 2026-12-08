package com.smartautodoctor.app;

import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * A device identity that survives clearing the app data and reinstalling.
 *
 * The licence server binds a code to a device id. A random id kept in the web storage is lost the
 * moment the app data is cleared or the app is installed again, and the same phone then looks like
 * a second device, so a one-device code is burned. Settings.Secure.ANDROID_ID does not change when
 * the app data is cleared or the app is reinstalled; it is per device, per user and per signing key.
 * It is hashed here and never leaves the phone except as this short id.
 *
 * One consequence to keep in mind: the value is tied to the signing key. If the app is ever signed
 * with a different key, every phone gets a new id and the licences bound to the old ids need a
 * device reset on the server.
 */
@CapacitorPlugin(name = "DeviceInfo")
public class DeviceInfoPlugin extends Plugin {

    @PluginMethod
    public void get(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("id", stableId());
        ret.put("platform", "android");
        call.resolve(ret);
    }

    private String stableId() {
        String raw = null;
        try {
            raw = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ANDROID_ID);
        } catch (Exception e) {
            // no readable id on this build: the app falls back to its stored id
        }
        if (raw == null || raw.trim().isEmpty()) return null;
        if ("9774d56d682e549c".equals(raw)) return null; // the known broken value from old Android builds
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] h = md.digest(raw.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder("dev-");
            for (int i = 0; i < 8; i++) sb.append(String.format("%02x", h[i]));
            return sb.toString();
        } catch (Exception e) {
            return null;
        }
    }
}
