package com.smartautodoctor.app;

import android.content.Intent;
import android.graphics.Canvas;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;
import android.view.ViewGroup;
import android.webkit.WebView;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * One tap: the sheet the phone is showing becomes a real PDF file, and the share sheet opens with it.
 *
 * Why this lives in the native shell: a web page has no PDF engine. The only thing that can turn the
 * sheet into a PDF is a renderer, and inside the app that renderer is this WebView. Drawing the
 * WebView into a PdfDocument gives a file made by the same renderer that prints the sheet, so the
 * Arabic shaping, the bidi order, the numbers, the band, the frame and the column rules are the ones
 * the workshop already accepted on paper. A PDF generator written in JavaScript would be a second
 * layout engine and would not match.
 *
 * What the app must do before calling this: put the sheet on screen at its print width (the app's
 * own paperize step does that), so the drawing here is the printed layout and not the phone layout.
 *
 * Known limits, to be checked on a real phone before this is relied on:
 *  - The WebView is temporarily laid out at the full height of the sheet so it can be drawn past the
 *    screen; long sheets depend on that resize landing before the draw.
 *  - Text drawn this way is pixels in a PDF, not selectable text. For a sheet that goes to a customer
 *    that is the same as a scan of the printout; it is not the same as the browser's PDF, which keeps
 *    real text. If selectable Arabic text is required, the browser print dialog stays the way.
 */
@CapacitorPlugin(name = "PdfShare")
public class PdfSharePlugin extends Plugin {

    private static final int A4_W = 595;   // A4 at 72 dpi, in points
    private static final int A4_H = 842;

    @PluginMethod
    public void shareSheet(final PluginCall call) {
        final String name = safeName(call.getString("name", "sheet"));
        final String title = call.getString("title", "PDF");
        getActivity().runOnUiThread(() -> {
            try {
                WebView wv = getBridge().getWebView();
                File pdf = render(wv, name);
                if (pdf == null) {
                    call.reject("the sheet could not be drawn");
                    return;
                }
                Uri uri = FileProvider.getUriForFile(
                        getContext(),
                        getContext().getPackageName() + ".fileprovider",
                        pdf);
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("application/pdf");
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(send, title);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(chooser);
                JSObject ret = new JSObject();
                ret.put("ok", true);
                ret.put("file", pdf.getName());
                ret.put("bytes", pdf.length());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("share failed: " + e.getMessage());
            }
        });
    }

    /** Draw the sheet page by page into a PDF file in the app's cache. */
    private File render(WebView wv, String name) throws Exception {
        int width = wv.getWidth();
        if (width <= 0) return null;
        float scale = (float) wv.getScale();
        int contentHeight = (int) Math.ceil(wv.getContentHeight() * scale);
        if (contentHeight <= 0) return null;

        // the sheet may be taller than the screen: lay the view out at its full height, draw, restore
        ViewGroup.LayoutParams lp = wv.getLayoutParams();
        int oldHeight = lp.height;
        int oldScroll = wv.getScrollY();
        lp.height = contentHeight;
        wv.setLayoutParams(lp);
        wv.measure(android.view.View.MeasureSpec.makeMeasureSpec(width, android.view.View.MeasureSpec.EXACTLY),
                   android.view.View.MeasureSpec.makeMeasureSpec(contentHeight, android.view.View.MeasureSpec.EXACTLY));
        wv.layout(0, 0, width, contentHeight);
        wv.scrollTo(0, 0);

        double pageHeightPx = width * (double) A4_H / A4_W;
        int pages = (int) Math.ceil(contentHeight / pageHeightPx);
        PdfDocument doc = new PdfDocument();
        try {
            for (int i = 0; i < pages; i++) {
                PdfDocument.PageInfo info = new PdfDocument.PageInfo.Builder(A4_W, A4_H, i + 1).create();
                PdfDocument.Page page = doc.startPage(info);
                Canvas c = page.getCanvas();
                float s = A4_W / (float) width;
                c.scale(s, s);
                c.translate(0, -(float) (i * pageHeightPx));
                wv.draw(c);
                doc.finishPage(page);
            }
            File dir = new File(getContext().getCacheDir(), "sheets");
            if (!dir.exists() && !dir.mkdirs()) return null;
            File out = new File(dir, name + ".pdf");
            OutputStream os = new FileOutputStream(out);
            try { doc.writeTo(os); } finally { os.close(); }
            return out;
        } finally {
            doc.close();
            lp.height = oldHeight;
            wv.setLayoutParams(lp);
            wv.scrollTo(0, oldScroll);
        }
    }

    private String safeName(String s) {
        String t = (s == null ? "sheet" : s).replaceAll("[^A-Za-z0-9\\u0600-\\u06FF_-]+", "-");
        if (t.length() > 40) t = t.substring(0, 40);
        return t.isEmpty() ? "sheet" : t;
    }
}
