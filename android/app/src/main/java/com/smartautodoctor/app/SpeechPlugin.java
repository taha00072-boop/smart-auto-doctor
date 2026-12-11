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
 * One recognizer per dictation, never a reused one. Android's SpeechRecognizer keeps its own audio
 * session, and a session that was stopped or cancelled does not reliably accept another
 * startListening(): the next call returns ERROR_CLIENT or ERROR_RECOGNIZER_BUSY at once, which on
 * the phone looks like the start tone playing and the mic closing by itself. So every attempt
 * builds a fresh recognizer and destroys it when that attempt ends, and a busy answer is retried
 * once with a new instance before anything is reported to the page.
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
    /* every attempt gets a number: a callback that arrives after its attempt was thrown away
       (because the person stopped, or the panel closed) is ignored instead of answering twice */
    private int session = 0;
    private int busyRetries = 0;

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
        session++;
        destroyRecognizer();
        if (pending != null) { pending.reject("The mic was stopped.", "aborted"); pending = null; }
        call.resolve();
    }

    private void start(final PluginCall call) {
        boolean ok = false;
        try { ok = SpeechRecognizer.isRecognitionAvailable(getContext()); } catch (Exception e) { ok = false; }
        if (!ok) { call.reject("This phone has no speech service.", "unavailable"); return; }
        if (pending != null) { call.reject("The mic is already listening.", "busy"); return; }
        pending = call;
        busyRetries = 0;
        begin(call.getString("lang", "ar-EG"));
    }

    /** One dictation: a brand new recognizer, its own listener, and nothing left over. */
    private void begin(final String lang) {
        main.post(new Runnable() {
            @Override
            public void run() {
                destroyRecognizer();
                final int my = ++session;
                try {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                } catch (Exception e) {
                    recognizer = null;
                    finish(my, "failed", null);
                    return;
                }
                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override public void onReadyForSpeech(Bundle params) { }
                    @Override public void onBeginningOfSpeech() { }
                    @Override public void onRmsChanged(float rmsdB) { }
                    @Override public void onBufferReceived(byte[] buffer) { }
                    @Override public void onEndOfSpeech() { }
                    @Override public void onEvent(int eventType, Bundle params) { }

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        if (my != session) return;
                        ArrayList<String> part = partialResults == null ? null : partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        if (part != null && !part.isEmpty()) {
                            JSObject ev = new JSObject();
                            ev.put("text", part.get(0));
                            notifyListeners("partial", ev);
                        }
                    }

                    @Override
                    public void onResults(Bundle results) {
                        if (my != session) return;
                        ArrayList<String> found = results == null ? null : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        String text = (found != null && !found.isEmpty()) ? found.get(0) : "";
                        finish(my, null, text);
                    }

                    @Override
                    public void onError(int error) {
                        if (my != session) return;
                        /* the recognizer of the attempt before may still be letting go of the mic:
                           that is a wait, not a failure. One retry on a fresh instance. */
                        if ((error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || error == SpeechRecognizer.ERROR_CLIENT)
                            && busyRetries < 1 && pending != null) {
                            busyRetries++;
                            session++;
                            destroyRecognizer();
                            main.postDelayed(new Runnable() {
                                @Override public void run() { if (pending != null) begin(lang); }
                            }, 350);
                            return;
                        }
                        finish(my, codeFor(error), null);
                    }
                });
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                try {
                    recognizer.startListening(i);
                } catch (Exception e) {
                    finish(my, "failed", null);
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

    private void finish(int my, String error, String text) {
        if (my != session) return;
        session++;
        final PluginCall call = pending;
        pending = null;
        destroyRecognizer();
        if (call == null) return;
        if (error != null) { call.reject(error, error); return; }
        JSObject ret = new JSObject();
        ret.put("text", text == null ? "" : text);
        call.resolve(ret);
    }

    /** Throw the instance away rather than reusing it: a released session is what makes the next
        dictation start cleanly. Always on the main thread, never from inside a callback stack. */
    private void destroyRecognizer() {
        final SpeechRecognizer old = recognizer;
        recognizer = null;
        if (old == null) return;
        main.post(new Runnable() {
            @Override
            public void run() {
                try { old.destroy(); } catch (Exception e) { }
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        session++;
        destroyRecognizer();
        if (pending != null) { pending.reject("The app closed the mic.", "aborted"); pending = null; }
        super.handleOnDestroy();
    }
}
