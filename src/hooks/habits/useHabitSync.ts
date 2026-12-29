import { useEffect } from 'react';
import { useHabitStore, useAuthStore } from '../../store';
import { db } from '../../db';
import { calcularTotalPuntos } from '../../utils/pointsEngine';
import { actualizarRacha, recordHistorico } from '../../utils/streakEngine';

let loadedForUserId: string | null = null;

async function cargarTodo(userId: string) {
  const [habits, logs, saved, badges, points] = await Promise.all([
    db.habits.where('userId').equals(userId).toArray(),
    db.habitLogs.toArray(),
    db.streaks.toArray(),
    db.badges.toArray(),
    db.pointEntries.where('userId').equals(userId).toArray(),
  ]);

  const streaks = habits.map((habit) => {
    const previa = saved.find((s) => s.habitId === habit.id);
    const racha = actualizarRacha(habit, logs, previa);
    const record = recordHistorico(habit, logs, previa?.reiniciadaEn);
    return { ...racha, rachaMaxima: Math.max(racha.rachaMaxima, record) };
  });

  // Todo de una vez: si los hábitos llegan antes que los registros, las rachas salen en cero.
  useHabitStore.setState({
    habits,
    logs,
    streaks,
    badges,
    pointEntries: points,
    totalPoints: calcularTotalPuntos(points),
  });
}

export function useHabitSync() {
  const user = useAuthStore((s) => s.user);
  const setLoading = useHabitStore((s) => s.setLoading);

  useEffect(() => {
    if (!user) return;
    if (loadedForUserId === user.id) return;
    loadedForUserId = user.id;
    setLoading(true);
    cargarTodo(user.id)
      .catch((err) => {
        loadedForUserId = null;
        console.error('Error loading habits:', err);
      })
      .finally(() => setLoading(false));
  }, [user, setLoading]);
}
