package com.richys.tracker;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

@CapacitorPlugin(name = "Reminder")
public class ReminderPlugin extends Plugin {
    private static ReminderPlugin instance;
    private static PluginCall pending;

    @Override
    public void load() {
        super.load();
        instance = this;
    }

    /** Reemplaza todos los avisos. Se programan aunque falte el permiso: sonarán cuando se conceda. */
    @PluginMethod
    public void sync(PluginCall call) {
        JSArray reminders = call.getArray("reminders");
        if (reminders == null) {
            call.reject("reminders is required");
            return;
        }
        try {
            ReminderStore.ensureChannel(getContext());
            ReminderStore.sync(getContext(), reminders);
        } catch (JSONException e) {
            call.reject("invalid reminders", e);
            return;
        }
        if (!needsNotificationPermission()) {
            finishSync(getContext(), call);
            return;
        }
        if (Boolean.TRUE.equals(call.getBoolean("ask", false)) && reminders.length() > 0) {
            pending = call;
            ((MainActivity) getActivity()).requestNotificationPermission();
            return;
        }
        resolveDenied(call);
    }

    static void onNotificationPermissionResult(boolean granted) {
        PluginCall call = pending;
        pending = null;
        if (call == null) return;
        ReminderPlugin plugin = instance;
        if (granted && plugin != null) finishSync(plugin.getContext(), call);
        else resolveDenied(call);
    }

    private boolean needsNotificationPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return false;
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED;
    }

    private static void resolveDenied(PluginCall call) {
        JSObject result = new JSObject();
        result.put("ok", false);
        call.resolve(result);
    }

    private static void finishSync(Context context, PluginCall call) {
        boolean exact = ReminderStore.canExact(context);
        String confirm = call.getString("confirm");
        if (confirm != null) {
            if (!exact) ReminderStore.requestExactSettings(context);
            ReminderStore.show(context, ReminderStore.CONFIRM_ID, "Recordatorio activado", confirm);
        }
        JSObject result = new JSObject();
        result.put("ok", true);
        result.put("exact", exact);
        call.resolve(result);
    }
}
