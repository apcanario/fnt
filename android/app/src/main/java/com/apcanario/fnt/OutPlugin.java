package com.apcanario.fnt;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.annotation.RequiresApi;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import org.json.JSONException;

/**
 * Save TTF. The web view of Android has no download, so src/native.ts hands the file over here: begin() makes a folder for this save,
 * write({ name, offset, data }) adds one piece in base64, and save({ name, type, bytes }) copies the file into Downloads and answers
 * { saved: true, name }, with the name that Android gave it there. What is not whole never leaves the app (OutFiles).
 * Downloads needs Android 10. Before it, that takes a permission for all files, which the app does not ask for: save() answers
 * { saved: false }, and the page calls share({ name, type, bytes }), which opens the share sheet.
 * Capacitor calls this on a thread of its own, one call after the other: the picture does not wait.
 */
@CapacitorPlugin(name = "Out")
public class OutPlugin extends Plugin {

    private OutFiles out;

    @Override
    public void load() {
        out = new OutFiles(new File(getContext().getCacheDir(), "out"));
    }

    @PluginMethod
    public void begin(PluginCall call) {
        try {
            out.begin(System.currentTimeMillis());
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("not begun: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        String data = call.getString("data");
        Integer offset = call.getInt("offset");
        try {
            if (data == null || offset == null) throw new IOException("name, offset and data are needed");
            out.write(call.getString("name"), offset, Base64.decode(data, Base64.DEFAULT));
            call.resolve();
        } catch (IOException | RuntimeException e) {
            out.drop();
            call.reject("not written: " + e.getMessage(), e);
        }
    }

    /** The file of a call, when it is whole. */
    private File file(PluginCall call) throws IOException, JSONException {
        return out.whole(call.getString("name"), call.getData().getLong("bytes"));
    }

    private static String type(PluginCall call) {
        String type = call.getString("type");
        return type == null || type.isEmpty() ? "application/octet-stream" : type;
    }

    @PluginMethod
    public void save(PluginCall call) {
        JSObject answer = new JSObject();
        try {
            File file = file(call);
            boolean can = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q;
            if (can) {
                answer.put("name", toDownloads(file, type(call)));
                out.drop();
            }
            answer.put("saved", can);
            call.resolve(answer);
        } catch (IOException | JSONException | RuntimeException e) {
            out.drop();
            call.reject("not saved: " + e.getMessage(), e);
        }
    }

    /** The whole file, or nothing. Gives its name there: Android writes "(1)" behind a name that is taken. */
    @RequiresApi(Build.VERSION_CODES.Q)
    private String toDownloads(File file, String type) throws IOException {
        ContentResolver to = getContext().getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Downloads.DISPLAY_NAME, file.getName());
        v.put(MediaStore.Downloads.MIME_TYPE, type);
        v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
        v.put(MediaStore.Downloads.IS_PENDING, 1);
        Uri uri = to.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new IOException("Downloads refused the file");
        try {
            try (InputStream from = new FileInputStream(file); OutputStream there = to.openOutputStream(uri)) {
                if (there == null) throw new IOException("Downloads gave no place");
                byte[] part = new byte[64 * 1024];
                for (int n; (n = from.read(part)) > 0; ) there.write(part, 0, n);
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.Downloads.IS_PENDING, 0);
            if (to.update(uri, done, null, null) != 1) throw new IOException("Downloads did not keep the file");
        } catch (IOException | RuntimeException e) {
            to.delete(uri, null, null);
            throw e;
        }
        try (Cursor row = to.query(uri, new String[] { MediaStore.Downloads.DISPLAY_NAME }, null, null, null)) {
            if (row != null && row.moveToFirst() && row.getString(0) != null) return row.getString(0);
        } catch (RuntimeException e) {
            // the file is there; only its name was not told
        }
        return file.getName();
    }

    @PluginMethod
    public void share(PluginCall call) {
        try {
            File file = file(call);
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND).setType(type(call)).putExtra(Intent.EXTRA_STREAM, uri);
            send.setClipData(ClipData.newRawUri(file.getName(), uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent sheet = Intent.createChooser(send, null);
            getActivity().runOnUiThread(() -> {
                try {
                    getActivity().startActivity(sheet);
                    call.resolve();
                } catch (RuntimeException e) {
                    call.reject("not shared: " + e.getMessage(), e);
                }
            });
        } catch (IOException | JSONException | RuntimeException e) {
            call.reject("not shared: " + e.getMessage(), e);
        }
    }
}
