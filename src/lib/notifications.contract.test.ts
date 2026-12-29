import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('native reminders use the Reminder plugin', () => {
  const src = readFileSync('src/lib/notifications.ts', 'utf8');

  it('syncs the whole plan through the plugin, not LocalNotifications', () => {
    assert.match(src, /registerPlugin<ReminderPlugin>\('Reminder'\)/);
    assert.match(src, /NativeReminders\.sync\(/);
    assert.doesNotMatch(src, /LocalNotifications/);
    assert.doesNotMatch(src, /isExactNotification/);
  });

  it('sends days and date, not only the hour', () => {
    assert.match(src, /days,\s+date,\s+from,/);
  });
});
