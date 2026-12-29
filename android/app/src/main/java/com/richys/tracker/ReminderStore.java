package com.richys.tracker;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.HashMap;
import java.util.Map;

final class ReminderStore {
    static final String CHANNEL_ID = "richys-reminders";
    static final String ACTION_FIRE = "com.richys.tracker.REMINDER";
    static final int CONFIRM_ID = 2147483630;
    private static final String PREFS = "richys_reminders";

    private ReminderStore() {}

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            "Recordatorios",
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("Avisos de hábitos y tareas");
        channel.enableVibration(true);
        channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        manager.createNotificationChannel(channel);
    }

    /** Deja programados exactamente estos avisos y cancela los demás. */
    static void sync(Context context, JSONArray reminders) throws JSONException {
        Map<String, JSONObject> wanted = new HashMap<>();
        for (int i = 0; i < reminders.length(); i++) {
            JSONObject reminder = reminders.getJSONObject(i);
            wanted.put(String.valueOf(reminder.getInt("id")), reminder);
        }
        SharedPreferences.Editor editor = prefs(context).edit();
        for (String key : prefs(context).getAll().keySet()) {
            if (wanted.containsKey(key)) continue;
            cancelAlarm(context, key);
            editor.remove(key);
        }
        for (Map.Entry<String, JSONObject> entry : wanted.entrySet()) {
            editor.putString(entry.getKey(), entry.getValue().toString());
            scheduleAlarm(context, Integer.parseInt(entry.getKey()), entry.getValue());
        }
        editor.apply();
    }

    /** Llegó la hora: avisa y programa la siguiente vez, si la hay. */
    static void fire(Context context, int id) {
        JSONObject reminder = read(context, String.valueOf(id));
        if (reminder == null) return;
        show(context, id, reminder.optString("title"), reminder.optString("body"));
        if (!scheduleAlarm(context, id, reminder)) delete(context, id);
    }

    /**
     * Android borra las alarmas al apagarse, y al cambiar de zona horaria conservan la hora de la
     * anterior: se programan de nuevo. Las de una sola vez que se perdieron avisan ahora.
     */
    static void restoreAll(Context context) {
        for (String key : prefs(context).getAll().keySet()) {
            JSONObject reminder = read(context, key);
            if (reminder == null) continue;
            int id = Integer.parseInt(key);
            if (scheduleAlarm(context, id, reminder)) continue;
            if (reminder.optBoolean("late")) {
                show(context, id, reminder.optString("title"), reminder.optString("body"));
            }
            cancelAlarm(context, key);
            delete(context, id);
        }
    }

    private static JSONObject read(Context context, String key) {
        String saved = prefs(context).getString(key, null);
        if (saved == null) return null;
        try {
            return new JSONObject(saved);
        } catch (JSONException e) {
            return null;
        }
    }

    private static void delete(Context context, int id) {
        prefs(context).edit().remove(String.valueOf(id)).apply();
    }

    private static long nextTrigger(JSONObject reminder) {
        // Los avisos guardados por versiones anteriores no traen días: siguen a diario
        // hasta que se abre la app y se vuelven a programar.
        JSONArray list = reminder.optJSONArray("days");
        int days = list == null ? ReminderSchedule.EVERY_DAY : 0;
        for (int i = 0; list != null && i < list.length(); i++) days |= 1 << list.optInt(i);
        return ReminderSchedule.next(
            reminder.optInt("hour"),
            reminder.optInt("minute"),
            days,
            reminder.isNull("date") ? null : reminder.optString("date"),
            reminder.isNull("from") ? null : reminder.optString("from"),
            System.currentTimeMillis()
        );
    }

    /** Devuelve false si el aviso ya no tiene una próxima vez. */
    private static boolean scheduleAlarm(Context context, int id, JSONObject reminder) {
        long trigger = nextTrigger(reminder);
        if (trigger < 0) return false;
        AlarmManager alarmManager = context.getSystemService(AlarmManager.class);
        if (alarmManager == null) return true;
        PendingIntent pending = fireIntent(context, id, PendingIntent.FLAG_UPDATE_CURRENT);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarmManager.canScheduleExactAlarms()) {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pending);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pending);
            } else {
                alarmManager.setExact(AlarmManager.RTC_WAKEUP, trigger, pending);
            }
        } catch (SecurityException e) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pending);
        }
        return true;
    }

    static boolean canExact(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager alarmManager = context.getSystemService(AlarmManager.class);
        return alarmManager == null || alarmManager.canScheduleExactAlarms();
    }

    static void requestExactSettings(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return;
        Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
        intent.setData(android.net.Uri.parse("package:" + context.getPackageName()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        context.startActivity(intent);
    }

    private static void cancelAlarm(Context context, String key) {
        AlarmManager alarmManager = context.getSystemService(AlarmManager.class);
        if (alarmManager == null) return;
        PendingIntent pending = fireIntent(context, Integer.parseInt(key), PendingIntent.FLAG_NO_CREATE);
        if (pending != null) {
            alarmManager.cancel(pending);
            pending.cancel();
        }
    }

    static void show(Context context, int id, String title, String body) {
        ensureChannel(context);
        Intent launch = new Intent(context, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent content = PendingIntent.getActivity(context, id, launch, flags);
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(content);
        NotificationManagerCompat.from(context).notify(id, builder.build());
    }

    private static PendingIntent fireIntent(Context context, int id, int extraFlags) {
        Intent intent = new Intent(context, ReminderPublisher.class);
        intent.setAction(ACTION_FIRE);
        intent.putExtra("id", id);
        int flags = extraFlags;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getBroadcast(context, id, intent, flags);
    }
}
