import { useCallback } from 'react';
import { useHabitStore, useAuthStore, useTaskStore, useJournalStore } from '../../store';
import { db } from '../../db';
import { getLocalDateStr } from '../../utils/dateUtils';
import { actualizarRacha, detectarMilestone } from '../../utils/streakEngine';
import {
  crearEntradaPuntos,
  BONUS_POR_MILESTONE,
  borrarPuntosDeHoy,
  calcularPuntosHabito,
} from '../../utils/pointsEngine';
import { evaluarBadges } from '../../utils/badges';
import { syncReminders } from '../../lib/notifications';

export function useHabitImpact() {
  const user = useAuthStore((s) => s.user);
  const upsertStreakInStore = useHabitStore((s) => s.upsertStreak);
  const setStreaksInStore = useHabitStore((s) => s.setStreaks);
  const addPointEntryInStore = useHabitStore((s) => s.addPointEntry);
  const addBadgesInStore = useHabitStore((s) => s.addBadges);
  const markBadgeAsSeenInStore = useHabitStore((s) => s.markBadgeAsSeen);

  const recalcularTodasLasRachas = useCallback(async () => {
    const store = useHabitStore.getState();
    if (!store.habits.length) return;

    const nuevasRachas = store.habits.map((habit) =>
      actualizarRacha(habit, store.logs, store.streaks.find((s) => s.habitId === habit.id)),
    );

    setStreaksInStore(nuevasRachas);
    await db.streaks.bulkPut(nuevasRachas).catch(e => console.error('Dexie streak bulk error:', e));
    void syncReminders();
  }, [setStreaksInStore]);

  const procesarPostCheck = useCallback(async (habitId: string, completado: boolean, fecha?: string) => {
    if (!user) return;
    const store = useHabitStore.getState();
    const habit = store.habits.find(h => h.id === habitId);
    if (!habit) return;

    const targetDate = fecha || getLocalDateStr();

    const existingStreak = store.streaks.find(s => s.habitId === habitId);
    const rachaAnterior = existingStreak?.rachaActual ?? 0;

    const nuevaRacha = actualizarRacha(habit, store.logs, existingStreak);
    upsertStreakInStore(nuevaRacha);

    await db.transaction('rw', [db.streaks, db.pointEntries], async () => {
      await db.streaks.put(nuevaRacha);

      if (!completado) {
        await borrarPuntosDeHoy(habitId, targetDate);
        return;
      }

      const puntosBase = calcularPuntosHabito(nuevaRacha.rachaActual);
      const sameDay = await db.pointEntries
        .where('[habitId+fecha]')
        .equals([habitId, targetDate])
        .toArray();

      if (!sameDay.some((entry) => entry.puntos === puntosBase)) {
        const entrada = crearEntradaPuntos(
          user.id,
          puntosBase,
          `+${puntosBase} por completar ${habit.nombre}`,
          targetDate,
          habitId,
          'habit'
        );
        addPointEntryInStore(entrada);
        await db.pointEntries.add(entrada);
      }

      const milestone = detectarMilestone(rachaAnterior, nuevaRacha.rachaActual);
      if (milestone) {
        const razonBuscada = `bonus racha ${milestone} días`;
        const existeBonus = (await db.pointEntries.where('habitId').equals(habitId).toArray())
          .some((entry) => entry.razon.includes(razonBuscada));
        if (!existeBonus) {
          const bonusAmt = BONUS_POR_MILESTONE[milestone] || 0;
          if (bonusAmt > 0) {
            const entryVal = crearEntradaPuntos(
              user.id,
              bonusAmt,
              `+${bonusAmt} ${razonBuscada} (${habit.nombre})`,
              targetDate,
              habitId,
              'habit'
            );
            addPointEntryInStore(entryVal);
            await db.pointEntries.add(entryVal);
          }
        }
      }
    });

    void syncReminders();

    const taskStore = useTaskStore.getState();
    const journalStore = useJournalStore.getState();
    const postImpactStore = useHabitStore.getState();

    const stats = {
      rachaMaximaGlobal: Math.max(...postImpactStore.streaks.map(s => s.rachaMaxima), 0),
      totalCompletados: postImpactStore.logs.filter(l => l.completado).length,
      totalHabitos: postImpactStore.habits.length,
      totalPuntos: postImpactStore.totalPoints,
      semanasPerfectas: 0,
      totalJournalEntries: journalStore.entries.length,
      totalTareasCompletadas: taskStore.tasks.filter(t => t.completada).length,
      totalAnimoPerfecto: journalStore.entries.filter(e => e.estadoAnimo === 5).length,
      todosHabitosConRacha: postImpactStore.habits.length > 0 && postImpactStore.streaks.every(s => s.rachaActual > 0),
    };

    const nuevosBadges = evaluarBadges(stats, postImpactStore.badges.map(b => b.id));
    if (nuevosBadges.length > 0) {
      addBadgesInStore(nuevosBadges);
      await db.badges.bulkAdd(nuevosBadges).catch(() => {});
    }
  }, [user, upsertStreakInStore, addPointEntryInStore, addBadgesInStore]);

  const confirmBadgeSeen = useCallback(async (badgeId: string) => {
    markBadgeAsSeenInStore(badgeId);
    await db.badges.update(badgeId, { visto: true }).catch(() => {});
  }, [markBadgeAsSeenInStore]);

  return {
    recalcularTodasLasRachas,
    procesarPostCheck,
    confirmBadgeSeen
  };
}
