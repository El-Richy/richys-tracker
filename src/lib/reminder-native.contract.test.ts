import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('native reminder alarm path', () => {
  const plugin = readFileSync('android/app/src/main/java/com/richys/tracker/ReminderPlugin.java', 'utf8');
  const store = readFileSync('android/app/src/main/java/com/richys/tracker/ReminderStore.java', 'utf8');
  const publisher = readFileSync('android/app/src/main/java/com/richys/tracker/ReminderPublisher.java', 'utf8');
  const main = readFileSync('android/app/src/main/java/com/richys/tracker/MainActivity.java', 'utf8');
  const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
  const js = readFileSync('src/lib/notifications.ts', 'utf8');

  it('does not schedule Capacitor LocalNotifications', () => {
    assert.doesNotMatch(js, /LocalNotifications|isExactNotification/);
    assert.doesNotMatch(plugin + store + main, /LocalNotifications|isExactNotification|ActivityCompat/);
  });

  it('requests permission with Activity Result', () => {
    assert.match(main, /ActivityResultContracts\.RequestPermission/);
    assert.doesNotMatch(main, /requestPermissions\s*\(/);
  });

  it('uses exact alarms and the stored reminder as source', () => {
    assert.match(store, /setExactAndAllowWhileIdle\(AlarmManager\.RTC_WAKEUP/);
    assert.doesNotMatch(store + publisher, /putExtra\([^)]*Notification/);
    assert.match(publisher, /ReminderStore\.fire\(/);
    assert.match(store, /ReminderSchedule\.next\(/);
  });

  it('confirms a saved reminder inside the app, not in the tray', () => {
    assert.doesNotMatch(plugin, /ReminderStore\.show\(/);
    assert.match(js, /showToast\(`Recordatorio activado/);
  });

  it('declares USE_EXACT_ALARM and does not clear the tray', () => {
    assert.match(manifest, /android\.permission\.USE_EXACT_ALARM/);
    assert.doesNotMatch(js, /startNotificationLifecycle|removeAllDeliveredNotifications/);
  });

  it('does not read reminders before the phone is unlocked', () => {
    // Las preferencias normales no se pueden leer antes del primer desbloqueo.
    assert.doesNotMatch(manifest, /directBootAware|LOCKED_BOOT_COMPLETED/);
  });

  it('resyncs reminders on import, reset and logout', () => {
    const settings = readFileSync('src/pages/SettingsPage.tsx', 'utf8');
    assert.equal((settings.match(/await syncReminders\(\)/g) || []).length, 2);
  });
});
