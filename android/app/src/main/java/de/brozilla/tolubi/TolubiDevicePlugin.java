package de.brozilla.tolubi;

import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The phone's model ("samsung SM-A546B"), for the licence server: the same
 * purchase on the same model keeps its place among the three devices after
 * a reinstall (src/lib/deviceModel.js).
 *
 * Maker and model only. Deliberately NO Android id, serial number or any
 * other identifier of this one device: Tolubi is a children's app.
 */
@CapacitorPlugin(name = "TolubiDevice")
public class TolubiDevicePlugin extends Plugin {

    @PluginMethod
    public void model(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("model", (Build.MANUFACTURER + " " + Build.MODEL).trim());
        call.resolve(ret);
    }
}
