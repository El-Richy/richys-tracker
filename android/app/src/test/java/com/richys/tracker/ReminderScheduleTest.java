package com.richys.tracker;

import static org.junit.Assert.assertEquals;

import java.util.Calendar;
import org.junit.Test;

public class ReminderScheduleTest {
    private static final int TUESDAY = 1 << 2;
    private static final int WEDNESDAY = 1 << 3;

    private static long at(int year, int month, int day, int hour, int minute) {
        Calendar calendar = Calendar.getInstance();
        calendar.clear();
        calendar.set(year, month - 1, day, hour, minute);
        return calendar.getTimeInMillis();
    }

    private static final long NOW = at(2026, 12, 29, 9, 0); // martes

    @Test
    public void weeklyRemindersOnlyFireOnTheirDays() {
        long first = ReminderSchedule.next(14, 0, WEDNESDAY, null, "2026-12-29", NOW);
        assertEquals(at(2026, 12, 30, 14, 0), first);
        long second = ReminderSchedule.next(14, 0, WEDNESDAY, null, "2026-12-29", first);
        assertEquals(at(2027, 1, 6, 14, 0), second);
    }

    @Test
    public void todayCountsUntilTheHourPasses() {
        assertEquals(at(2026, 12, 29, 14, 0), ReminderSchedule.next(14, 0, TUESDAY, null, null, NOW));
        assertEquals(at(2027, 1, 5, 8, 0), ReminderSchedule.next(8, 0, TUESDAY, null, null, NOW));
    }

    @Test
    public void fromSkipsTheDayAlreadyDone() {
        assertEquals(
            at(2026, 12, 30, 14, 0),
            ReminderSchedule.next(14, 0, ReminderSchedule.EVERY_DAY, null, "2026-12-30", NOW)
        );
        assertEquals(at(2027, 1, 5, 14, 0), ReminderSchedule.next(14, 0, TUESDAY, null, "2026-12-30", NOW));
    }

    @Test
    public void datedRemindersFireOnce() {
        long only = ReminderSchedule.next(14, 0, 0, "2027-01-05", null, NOW);
        assertEquals(at(2027, 1, 5, 14, 0), only);
        assertEquals(-1, ReminderSchedule.next(14, 0, 0, "2027-01-05", null, only));
    }

    @Test
    public void noDaysNeverFires() {
        assertEquals(-1, ReminderSchedule.next(14, 0, 0, null, null, NOW));
    }
}
