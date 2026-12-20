package de.brozilla.tolubi;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

/**
 * Google Play's own rating dialog (In-App Review API), asked for from the
 * parent area only, behind the parent gate (src/lib/storeReview.js).
 *
 * Google decides whether the dialog really appears (it has its own quota)
 * and never tells the app whether a rating was given or how many stars:
 * the call resolves with shown=true when the flow ran, false when Play
 * could not start it. Nothing about the family leaves the device.
 */
@CapacitorPlugin(name = "TolubiReview")
public class TolubiReviewPlugin extends Plugin {

    @PluginMethod
    public void request(PluginCall call) {
        ReviewManager manager = ReviewManagerFactory.create(getContext());
        manager.requestReviewFlow().addOnCompleteListener(task -> {
            if (!task.isSuccessful() || getActivity() == null) {
                call.resolve(result(false));
                return;
            }
            ReviewInfo info = task.getResult();
            manager.launchReviewFlow(getActivity(), info)
                .addOnCompleteListener(done -> call.resolve(result(true)));
        });
    }

    private static JSObject result(boolean shown) {
        JSObject ret = new JSObject();
        ret.put("shown", shown);
        return ret;
    }
}
