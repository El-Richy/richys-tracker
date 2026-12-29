import { useMemo } from 'react';
import { useHabitStore } from '../store';
import { getDayOfWeekFromStr } from '../utils/dateUtils';
import { useToday } from './useToday';

/** Hábitos que tocan hoy y cuántos ya están hechos. */
export function useTodayProgress(): { done: number; total: number } {
  const habits = useHabitStore((s) => s.habits);
  const logs = useHabitStore((s) => s.logs);
  const today = useToday();
  return useMemo(() => {
    const weekday = getDayOfWeekFromStr(today);
    const due = habits.filter((habit) => habit.diasActivos.includes(weekday));
    const completed = new Set(logs.filter((log) => log.completado && log.fecha === today).map((log) => log.habitId));
    return { done: due.filter((habit) => completed.has(habit.id)).length, total: due.length };
  }, [habits, logs, today]);
}
