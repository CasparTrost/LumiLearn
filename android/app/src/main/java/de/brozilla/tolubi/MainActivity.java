package de.brozilla.tolubi;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/**
 * Tolubi for Android: the web app (dist-android, built by
 * `npm run build:android`) inside Capacitor's WebView, served from the app
 * itself — nothing is loaded from a server.
 *
 * Full screen like the web app installed to the home screen
 * (manifest.webmanifest "display": "fullscreen"): no status bar and no
 * navigation bar a child could tap away; a swipe from the edge shows them
 * for a moment.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // saving pictures and backups, printing (src/lib/nativeFiles.js)
        registerPlugin(TolubiFilesPlugin.class);
        // the phone's model, for a purchase after a reinstall (src/lib/deviceModel.js)
        registerPlugin(TolubiDevicePlugin.class);
        // Google Play's rating dialog, asked for in the parent area only (src/lib/storeReview.js)
        registerPlugin(TolubiReviewPlugin.class);
        // Google Play's age signals, in the USA only (src/lib/ageSignals.js)
        registerPlugin(TolubiAgePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        hideSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        // back from the Play purchase dialog, the print or the save screen
        if (hasFocus) hideSystemBars();
    }

    private void hideSystemBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
