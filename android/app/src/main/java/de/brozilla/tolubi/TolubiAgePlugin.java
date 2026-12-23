package de.brozilla.tolubi;

import android.app.Activity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.agesignals.AgeSignalsAccessRequest;
import com.google.android.play.agesignals.AgeSignalsException;
import com.google.android.play.agesignals.AgeSignalsManager;
import com.google.android.play.agesignals.AgeSignalsManagerFactory;
import com.google.android.play.agesignals.AgeSignalsRequest;
import com.google.android.play.agesignals.ApplicableAgeFeaturesRequest;
import com.google.android.play.agesignals.model.ApplicableAgeFeature;
import com.google.android.play.agesignals.model.AgeSignalsStatus;

/**
 * Google Play's age signals (Play Age Signals API), for the US states whose
 * laws oblige app stores to tell an app the age range of an account and
 * whether a parent has approved (src/lib/ageSignals.js says what is done
 * with the answer).
 *
 *   duty()    whether such a law applies to this account at all. Asks the
 *             Play Store app on this device; nothing is shown.
 *   signal()  the age range. Called only where duty() said yes: elsewhere
 *             Play would show the family a question we have no need for.
 *
 * The answer goes to the page once and is kept nowhere. Of what Play offers,
 * the install id and the date of an approval are not read: the app has no
 * use for them.
 */
@CapacitorPlugin(name = "TolubiAge")
public class TolubiAgePlugin extends Plugin {

    @PluginMethod
    public void duty(PluginCall call) {
        try {
            manager().getApplicableAgeFeatures(ApplicableAgeFeaturesRequest.builder().build())
                .addOnSuccessListener(r -> {
                    JSObject ret = new JSObject();
                    ret.put("mandatory", r.features().contains(ApplicableAgeFeature.MANDATORY_SHARING));
                    call.resolve(ret);
                })
                .addOnFailureListener(e -> call.resolve(failed(e)));
        } catch (RuntimeException e) {
            call.resolve(failed(e));
        }
    }

    @PluginMethod
    public void signal(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(failed(null));
            return;
        }
        try {
            AgeSignalsManager manager = manager();
            manager.requestAgeSignalsAccess(AgeSignalsAccessRequest.builder().setActivity(activity).build())
                .addOnSuccessListener(access -> {
                    Integer status = access.ageSignalsStatus();
                    if (status == null || status != AgeSignalsStatus.SHARED) {
                        JSObject ret = new JSObject();
                        ret.put("status", status == null ? AgeSignalsStatus.UNSPECIFIED : status);
                        call.resolve(ret);
                        return;
                    }
                    range(manager, call);
                })
                .addOnFailureListener(e -> call.resolve(failed(e)));
        } catch (RuntimeException e) {
            call.resolve(failed(e));
        }
    }

    private void range(AgeSignalsManager manager, PluginCall call) {
        manager.checkAgeSignals(AgeSignalsRequest.builder().build())
            .addOnSuccessListener(r -> {
                JSObject ret = new JSObject();
                ret.put("status", AgeSignalsStatus.SHARED);
                // a missing value stays missing: JSObject drops null
                ret.put("lower", r.ageLower());
                ret.put("upper", r.ageUpper());
                ret.put("source", r.ageRangeSource());
                ret.put("change", r.significantChangeStatus());
                call.resolve(ret);
            })
            .addOnFailureListener(e -> call.resolve(failed(e)));
    }

    private AgeSignalsManager manager() {
        return AgeSignalsManagerFactory.create(getContext().getApplicationContext());
    }

    /** { error: code }: Play's own error code, 0 where there is none. */
    private static JSObject failed(Exception e) {
        JSObject ret = new JSObject();
        ret.put("error", e instanceof AgeSignalsException ? ((AgeSignalsException) e).getErrorCode() : 0);
        return ret;
    }
}
