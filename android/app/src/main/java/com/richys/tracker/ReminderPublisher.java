package com.richys.tracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class ReminderPublisher extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
            || "android.intent.action.QUICKBOOT_POWERON".equals(action)) {
            ReminderStore.restoreAll(context);
            return;
        }
        if (!ReminderStore.ACTION_FIRE.equals(action)) return;
        ReminderStore.fire(context, intent.getIntExtra("id", -1));
    }
}
