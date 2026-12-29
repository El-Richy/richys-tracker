import type { Habit, HabitLog, Streak, EstadoRacha } from '../types';
import { addDays, getLocalDateStr, subtractDays, getDayOfWeekFromStr } from './dateUtils.ts';

/**
 * Calcula la racha actual para un hábito dado sus logs.
 * Optimizada para rendimiento usando un Set de fechas pre-filtradas.
 */
export function calcularRacha(
  habit: Habit,
  fechasCompletadas: Set<string>,
  rachaMaximaPrevia: number = 0,
): Streak {
  const hoy = getLocalDateStr();
  const hoyDow = getDayOfWeekFromStr(hoy);

  let rachaActual = 0;
  let diasGraciaConsecutivos = 0;

  const hoyCompletado = fechasCompletadas.has(hoy);
  const hoyEsDiaActivo = habit.diasActivos.includes(hoyDow);

  // 1. Verificar si hay un log con completado === true hoy
  if (hoyCompletado) {
    // 2. Si existe -> racha empieza en 1, luego cuenta hacia atrás
    rachaActual = 1;
  }
  // 3. Si no existe -> empieza en 0 y cuenta desde ayer (comportamiento por defecto)

  // Recorrer hacia atrás desde ayer (máx 365 días)
  for (let i = 1; i <= 365; i++) {
    const fechaStr = subtractDays(hoy, i);
    const dow = getDayOfWeekFromStr(fechaStr);
    const esDiaActivo = habit.diasActivos.includes(dow);

    if (!esDiaActivo) continue; // Skip días no activos

    if (fechasCompletadas.has(fechaStr)) {
      rachaActual++;
      diasGraciaConsecutivos = 0; // Reset al completar
    } else {
      diasGraciaConsecutivos++;
      if (diasGraciaConsecutivos > habit.diasGracia) {
        break; // Racha rota
      }
      // Día de gracia consumido — racha no se rompe ni incrementa
    }
  }

  // Determinar estado
  let estado: EstadoRacha;
  if (rachaActual === 0) {
    estado = 'rota';
  } else if (hoyEsDiaActivo && !hoyCompletado) {
    estado = 'en_riesgo';
  } else {
    estado = 'activa';
  }

  const rachaMaxima = Math.max(rachaActual, rachaMaximaPrevia);

  return {
    habitId: habit.id,
    rachaActual,
    rachaMaxima,
    ultimoCheck: hoyCompletado ? new Date().toISOString() : '',
    estado,
    diasGraciaRestantes: Math.max(0, habit.diasGracia - diasGraciaConsecutivos),
  };
}

/** Fechas completadas que cuentan para la racha: las posteriores al último reinicio. */
function fechasQueCuentan(habitId: string, logs: HabitLog[], reiniciadaEn?: string): Set<string> {
  const diaReinicio = reiniciadaEn && getLocalDateStr(new Date(reiniciadaEn));
  const fechas = new Set<string>();
  for (const log of logs) {
    if (log.habitId !== habitId || !log.completado) continue;
    if (diaReinicio && reiniciadaEn) {
      if (log.fecha < diaReinicio) continue;
      if (log.fecha === diaReinicio && (log.timestamp ?? '') <= reiniciadaEn) continue;
    }
    fechas.add(log.fecha);
  }
  return fechas;
}

/** Racha al día de hoy a partir de los registros, conservando récord y reinicio previos. */
export function actualizarRacha(habit: Habit, logs: HabitLog[], previa?: Streak): Streak {
  const fechas = fechasQueCuentan(habit.id, logs, previa?.reiniciadaEn);
  const racha = calcularRacha(habit, fechas, previa?.rachaMaxima ?? 0);
  return previa?.reiniciadaEn ? { ...racha, reiniciadaEn: previa.reiniciadaEn } : racha;
}

/** La racha más larga que muestran los registros. Recupera récords que versiones anteriores borraban. */
export function recordHistorico(habit: Habit, logs: HabitLog[], reiniciadaEn?: string): number {
  const fechas = fechasQueCuentan(habit.id, logs, reiniciadaEn);
  if (fechas.size === 0) return 0;
  const orden = [...fechas].sort();
  const ultima = orden[orden.length - 1];
  let actual = 0;
  let fallos = 0;
  let record = 0;
  for (let fecha = orden[0]; fecha <= ultima; fecha = addDays(fecha, 1)) {
    if (!habit.diasActivos.includes(getDayOfWeekFromStr(fecha))) continue;
    if (fechas.has(fecha)) {
      actual++;
      fallos = 0;
      record = Math.max(record, actual);
    } else if (++fallos > habit.diasGracia) {
      actual = 0;
    }
  }
  return record;
}

// ─── Milestones ──────────────────────────────────────────

export const MILESTONES_RACHA = [3, 7, 14, 30, 100] as const;

/**
 * Detecta si se alcanzó un nuevo milestone de racha.
 * Retorna el milestone alcanzado o null.
 */
export function detectarMilestone(
  rachaAnterior: number,
  rachaActual: number,
): number | null {
  for (const milestone of MILESTONES_RACHA) {
    if (rachaAnterior < milestone && rachaActual >= milestone) {
      return milestone;
    }
  }
  return null;
}
