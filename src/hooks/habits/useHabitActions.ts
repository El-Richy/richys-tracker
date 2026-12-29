import { useCallback } from 'react';
import { useHabitStore, useAuthStore } from '../../store';
import { db } from '../../db';
import type { Habit } from '../../types';
import { generateId } from '../../utils/idUtils';
import { syncReminders } from '../../lib/notifications';
import { describeHabitReminder } from '../../lib/reminderPlan';

export function useHabitActions() {
  const user = useAuthStore((s) => s.user);

  const addHabitToStore = useHabitStore((s) => s.addHabit);
  const updateHabitInStore = useHabitStore((s) => s.updateHabit);
  const removeHabitFromStore = useHabitStore((s) => s.removeHabit);

  const createHabit = useCallback(async (
    data: Pick<Habit, 'nombre' | 'color' | 'icono' | 'subtareas' | 'diasActivos' | 'diasGracia' | 'recordatorioHora' | 'prioridad'>
  ) => {
    if (!user) return;

    const habit: Habit = {
      id: generateId(),
      nombre: data.nombre,
      color: data.color,
      icono: data.icono,
      recordatorioHora: data.recordatorioHora ?? null,
      diasActivos: data.diasActivos,
      diasGracia: data.diasGracia,
      creadoEn: new Date().toISOString(),
      userId: user.id,
      subtareas: data.subtareas || [],
      prioridad: data.prioridad || 'media',
    };

    await db.habits.add(habit);
    addHabitToStore(habit);

    const aviso = describeHabitReminder(habit.recordatorioHora ?? '', habit.diasActivos);
    void syncReminders({ ask: aviso !== null, confirm: aviso });

    return habit;
  }, [user, addHabitToStore]);

  const editHabit = useCallback(async (
    id: string,
    updates: Partial<Pick<Habit, 'nombre' | 'color' | 'icono' | 'subtareas' | 'diasActivos' | 'diasGracia' | 'recordatorioHora' | 'prioridad'>>
  ) => {
    const previous = await db.habits.get(id);
    if (!previous) return;
    await db.habits.update(id, updates);
    updateHabitInStore(id, updates);

    const next = { ...previous, ...updates };
    const moved =
      next.recordatorioHora !== previous.recordatorioHora ||
      String(next.diasActivos) !== String(previous.diasActivos);
    const aviso = moved ? describeHabitReminder(next.recordatorioHora ?? '', next.diasActivos) : null;
    void syncReminders({ ask: aviso !== null, confirm: aviso });
  }, [updateHabitInStore]);

  const deleteHabit = useCallback(async (id: string) => {
    try {
      await db.transaction('rw', [db.habits, db.habitLogs, db.streaks, db.pointEntries], async () => {
        await db.pointEntries.where('habitId').equals(id).filter((entry) => entry.origenTipo === 'habit').delete();
        await db.habitLogs.where('habitId').equals(id).delete();
        await db.streaks.delete(id);
        await db.habits.delete(id);
      });
      removeHabitFromStore(id);
      void syncReminders();
    } catch (err) {
      console.error('Delete habit error:', err);
    }
  }, [removeHabitFromStore]);

  return { createHabit, editHabit, deleteHabit };
}
