package com.richys.tracker;

import java.util.Calendar;

/** Cuándo suena un aviso. Misma regla que nextFire en src/lib/reminderPlan.ts. */
final class ReminderSchedule {
    static final int EVERY_DAY = 0b1111111;

    private ReminderSchedule() {}

    /**
     * Próxima vez en milisegundos, o -1 si ya no va a sonar.
     *
     * @param days días de la semana como bits (bit 0 = domingo); se ignora si hay fecha
     * @param date "YYYY-MM-DD" del único día en que suena, o null
     * @param from "YYYY-MM-DD" del primer día en que puede sonar, o null
     */
    static long next(int hour, int minute, int days, String date, String from, long now) {
        if (date != null) {
            long only = at(date, hour, minute).getTimeInMillis();
            return only > now ? only : -1;
        }
        Calendar day = Calendar.getInstance();
        day.setTimeInMillis(now);
        setTime(day, hour, minute);
        if (from != null) {
            Calendar start = at(from, hour, minute);
            if (start.after(day)) day = start;
        }
        for (int i = 0; i <= 7; i++) {
            boolean active = (days & (1 << (day.get(Calendar.DAY_OF_WEEK) - 1))) != 0;
            if (active && day.getTimeInMillis() > now) return day.getTimeInMillis();
            day.add(Calendar.DAY_OF_MONTH, 1);
        }
        return -1;
    }

    private static Calendar at(String date, int hour, int minute) {
        String[] parts = date.split("-");
        Calendar calendar = Calendar.getInstance();
        calendar.set(
            Integer.parseInt(parts[0]),
            Integer.parseInt(parts[1]) - 1,
            Integer.parseInt(parts[2])
        );
        setTime(calendar, hour, minute);
        return calendar;
    }

    private static void setTime(Calendar calendar, int hour, int minute) {
        calendar.set(Calendar.HOUR_OF_DAY, hour);
        calendar.set(Calendar.MINUTE, minute);
        calendar.set(Calendar.SECOND, 0);
        calendar.set(Calendar.MILLISECOND, 0);
    }
}
