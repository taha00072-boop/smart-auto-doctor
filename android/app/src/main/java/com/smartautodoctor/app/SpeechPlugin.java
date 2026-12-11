package com.smartautodoctor.app;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;

/**
 * Speech to text inside the installed app.
 *
 * The page cannot do this by itself: an Android WebView exposes the Web Speech constructor but has
 * no speech service behind it, so starting it from the page takes the whole app down. This plugin
 * hands the same job to the phone's own recognizer instead, which is the component Android uses
 * for dictation, and returns the words to the page. Nothing is recorded by the app: the recognizer
 * does the listening, and the words come back as text.
 *
 * The microphone permission is asked for here, on the first tap, and a refusal is reported as
 * "denied" so the page can say so in place instead of looking dead.
 */
@CapacitorPlugin(
    name = "Speech",
    permissions = { @Permission(alias = "mic", strings = { Manifest.permission.RECORD_AUDIO }) }
)
public class SpeechPlugin extends Plugin {

    private SpeechRecognizer recognizer;
    private PluginCall pending;
    private final Handler main = new Handler(Looper.getMainLooper());

    /** Is there a speech service on this phone at all? Checked before the page offers the mic. */
    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        boolean ok = false;
        try { ok = SpeechRecognizer.isRecognitionAvailable(getContext()); } catch (Exception e) { ok = false; }
        ret.put("available", ok);
        call.resolve(ret);
    }

    @PluginMethod
    public void listen(PluginCall call) {
        if (getPermissionState("mic") != PermissionState.GRANTED) {
            requestPermissionForAlias("mic", call, "micPermission");
            return;
        }
        start(call);
    }

    @PermissionCallback
    private void micPermission(PluginCall call) {
        if (getPermissionState("mic") == PermissionState.GRANTED) start(call);
        else call.reject("The microphone permission was refused.", "denied");
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopListening();
        if (pending != null) { pending.reject("The mic was stopped.", "aborted"); pending = null; }
        call.resolve();
    }

    private void start(final PluginCall call) {
        boolean ok = false;
        try { ok = SpeechRecognizer.isRecognitionAvailable(getContext()); } catch (Exception e) { ok = false; }
        if (!ok) { call.reject("This phone has no speech service.", "unavailable"); return; }
        if (pending != null) { call.reject("The mic is already listening.", "busy"); return; }
        pending = call;
        final String lang = call.getString("lang", "ar-EG");
        main.post(new Runnable() {
            @Override
            public void run() {
                try {
                    if (recognizer == null) recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                    recognizer.setRecognitionListener(new RecognitionListener() {
                        @Override public void onReadyForSpeech(Bundle params) { }
                        @Override public void onBeginningOfSpeech() { }
                        @Override public void onRmsChanged(float rmsdB) { }
                        @Override public void onBufferReceived(byte[] buffer) { }
                        @Override public void onEndOfSpeech() { }
                        @Override public void onEvent(int eventType, Bundle params) { }

                        @Override
                        public void onPartialResults(Bundle partialResults) {
                            ArrayList<String> part = partialResults == null ? null : partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                            if (part != null && !part.isEmpty()) {
                                JSObject ev = new JSObject();
                                ev.put("text", part.get(0));
                                notifyListeners("partial", ev);
                            }
                        }

                        @Override
                        public void onResults(Bundle results) {
                            ArrayList<String> found = results == null ? null : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                            String text = (found != null && !found.isEmpty()) ? found.get(0) : "";
                            finish(null, text);
                        }

                        @Override
                        public void onError(int error) {
                            finish(codeFor(error), null);
                        }
                    });
                    Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                    i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                    i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                    recognizer.startListening(i);
                } catch (Exception e) {
                    finish("failed", null);
                }
            }
        });
    }

    /** Android's error numbers turned into the words the page already understands. */
    private String codeFor(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "no-speech";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "denied";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "network";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "not-readable";
            case SpeechRecognizer.ERROR_CLIENT:
                return "aborted";
            case SpeechRecognizer.ERROR_AUDIO:
                return "no-device";
            case SpeechRecognizer.ERROR_SERVER:
                return "service-not-allowed";
            default:
                return "failed";
        }
    }

    private void finish(String error, String text) {
        final PluginCall call = pending;
        pending = null;
        stopListening();
        if (call == null) return;
        if (error != null) { call.reject(error, error); return; }
        JSObject ret = new JSObject();
        ret.put("text", text == null ? "" : text);
        call.resolve(ret);
    }

    private void stopListening() {
        if (recognizer == null) return;
        try { recognizer.stopListening(); } catch (Exception e) { }
        try { recognizer.cancel(); } catch (Exception e) { }
    }

    @Override
    protected void handleOnDestroy() {
        if (recognizer != null) {
            try { recognizer.destroy(); } catch (Exception e) { }
            recognizer = null;
        }
        super.handleOnDestroy();
    }
}
