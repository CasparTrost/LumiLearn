package de.brozilla.tolubi;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;

/**
 * What a browser does and a WebView does not: save a file, print the page.
 * Called from src/lib/nativeFiles.js (the Mal-Atelier's "Speichern" and
 * "Drucken", the parent area's backup).
 *
 * save   Android's own "save as" screen (ACTION_CREATE_DOCUMENT): the user
 *        picks where the file goes, so the app needs no storage permission
 *        and never sees the folders. Nothing leaves the device.
 * print  Android's print service with the WebView as the document; the
 *        page's print rules decide what is on paper. Resolves when the print
 *        screen is closed, so the page can take its print-only picture away.
 */
@CapacitorPlugin(name = "TolubiFiles")
public class TolubiFilesPlugin extends Plugin {

    private byte[] pending;

    @PluginMethod
    public void save(PluginCall call) {
        String data = call.getString("data");
        String name = call.getString("name", "Tolubi");
        String mime = call.getString("mime", "application/octet-stream");
        if (data == null) {
            call.reject("no data");
            return;
        }
        try {
            pending = Base64.decode(data, Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            call.reject("data is not base64");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mime);
        intent.putExtra(Intent.EXTRA_TITLE, name);
        startActivityForResult(call, intent, "saved");
    }

    @ActivityCallback
    private void saved(PluginCall call, ActivityResult result) {
        if (call == null) return;
        byte[] bytes = pending;
        pending = null;
        JSObject ret = new JSObject();
        Uri uri = result.getData() != null ? result.getData().getData() : null;
        if (result.getResultCode() != Activity.RESULT_OK || uri == null || bytes == null) {
            ret.put("saved", false);
            call.resolve(ret);
            return;
        }
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri)) {
            if (out == null) throw new java.io.IOException("no stream");
            out.write(bytes);
            ret.put("saved", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("could not write the file");
        }
    }

    @PluginMethod
    public void print(PluginCall call) {
        String name = call.getString("name", "Tolubi");
        getActivity().runOnUiThread(() -> {
            PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            if (pm == null) {
                call.reject("no print service");
                return;
            }
            final PrintDocumentAdapter inner = getBridge().getWebView().createPrintDocumentAdapter(name);
            pm.print(name, new PrintDocumentAdapter() {
                @Override
                public void onStart() { inner.onStart(); }

                @Override
                public void onLayout(PrintAttributes oldA, PrintAttributes newA, CancellationSignal cancel, LayoutResultCallback cb, Bundle extras) {
                    inner.onLayout(oldA, newA, cancel, cb, extras);
                }

                @Override
                public void onWrite(PageRange[] pages, ParcelFileDescriptor dest, CancellationSignal cancel, WriteResultCallback cb) {
                    inner.onWrite(pages, dest, cancel, cb);
                }

                @Override
                public void onFinish() {
                    inner.onFinish();
                    call.resolve();
                }
            }, new PrintAttributes.Builder().build());
        });
    }
}
