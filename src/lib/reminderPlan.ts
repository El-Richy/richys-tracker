import type { Habit, HabitLog, Streak, Task } from '../types';
import { addDays, getDayOfWeekFromStr, getLocalDateStr } from '../utils/dateUtils.ts';

/** Un aviso programado. Con `fecha` suena una sola vez; con `dias` se repite esos días de la semana. */
export interface Reminder {
  key: string;
  kind: 'habit' | 'task' | 'risk';
  body: string;
  hour: number;
  minute: number;
  /** Días de la semana (0 = domingo). Vacío si suena una sola vez. */
  days: number[];
  /** "YYYY-MM-DD" del único día en que suena. */
  date: string | null;
  /** Primer día en que puede sonar un aviso semanal. */
  from: string | null;
}

const RISK_HOUR = 22;

export function parseHourMinute(hora: string | null | undefined): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(hora ?? '');
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

function at(dateStr: string, hour: number, minute: number): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

/** Próxima vez que suena, o null si ya no va a sonar. La copia nativa está en ReminderSchedule.java. */
export function nextFire(
  reminder: Pick<Reminder, 'hour' | 'minute' | 'days' | 'date' | 'from'>,
  now: Date,
): Date | null {
  const { hour, minute, days, date, from } = reminder;
  if (date) {
    const only = at(date, hour, minute);
    return only > now ? only : null;
  }
  const today = getLocalDateStr(now);
  const start = from && from > today ? from : today;
  for (let i = 0; i <= 7; i++) {
    const day = addDays(start, i);
    if (!days.includes(getDayOfWeekFromStr(day))) continue;
    const candidate = at(day, hour, minute);
    if (candidate > now) return candidate;
  }
  return null;
}

type TaskTiming = Pick<Task, 'recordatorioHora' | 'deadline' | 'recordatorioFecha'>;

/** Día en que suena una tarea: su fecha o, si no tiene, el que se fijó al guardarla. */
export function taskReminderDate(task: TaskTiming): string | null {
  return task.deadline || task.recordatorioFecha || null;
}

/** Una tarea con hora y sin fecha suena una sola vez, la próxima vez que llegue esa hora. */
export function resolveReminderDate(
  task: Pick<Task, 'recordatorioHora' | 'deadline'>,
  now: Date = new Date(),
): string | undefined {
  const time = parseHourMinute(task.recordatorioHora);
  if (!time || task.deadline) return undefined;
  const today = getLocalDateStr(now);
  return at(today, time.hour, time.minute) > now ? today : addDays(today, 1);
}

/** Conserva el día ya fijado mientras no cambien la hora ni la fecha: así un aviso que ya sonó no revive. */
export function withReminderDate<T extends TaskTiming>(task: T, previous?: TaskTiming, now: Date = new Date()): T {
  const unchanged =
    previous !== undefined &&
    (previous.recordatorioHora || '') === (task.recordatorioHora || '') &&
    (previous.deadline || '') === (task.deadline || '');
  if (unchanged && previous.recordatorioFecha) {
    return { ...task, recordatorioFecha: previous.recordatorioFecha };
  }
  return { ...task, recordatorioFecha: resolveReminderDate(task, now) };
}

interface PlanInput {
  habits: Habit[];
  /** Registros de hoy. */
  logs: HabitLog[];
  streaks: Streak[];
  tasks: Task[];
  now: Date;
}

/** Todos los avisos que deben quedar programados. Lo que no salga de aquí, se cancela. */
export function planReminders({ habits, logs, streaks, tasks, now }: PlanInput): Reminder[] {
  const today = getLocalDateStr(now);
  const done = new Set(logs.filter((l) => l.completado && l.fecha === today).map((l) => l.habitId));
  const streakOf = new Map(streaks.map((s) => [s.habitId, s.rachaActual]));
  const plan: Reminder[] = [];

  for (const habit of habits) {
    const time = parseHourMinute(habit.recordatorioHora);
    if (time) {
      plan.push({
        key: habit.id,
        kind: 'habit',
        body: `⏰ Es hora de: ${habit.nombre}`,
        ...time,
        days: [...habit.diasActivos].sort(),
        date: null,
        from: done.has(habit.id) ? addDays(today, 1) : today,
      });
    }
    const activeToday = habit.diasActivos.includes(now.getDay());
    if (activeToday && !done.has(habit.id) && (streakOf.get(habit.id) ?? 0) > 0) {
      plan.push({
        key: `${habit.id}:risk`,
        kind: 'risk',
        body: `⚠️ Tu racha de ${habit.nombre} termina hoy`,
        hour: RISK_HOUR,
        minute: 0,
        days: [],
        date: today,
        from: null,
      });
    }
  }

  for (const task of tasks) {
    const time = parseHourMinute(task.recordatorioHora);
    const date = taskReminderDate(task);
    if (!time || !date || task.completada) continue;
    plan.push({ key: task.id, kind: 'task', body: `📌 ${task.titulo}`, ...time, days: [], date, from: null });
  }

  return plan.filter((reminder) => nextFire(reminder, now) !== null);
}

/** "martes, 5 de enero, 2:00 p. m." */
export function formatFire(date: Date): string {
  const day = date.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  const time = date.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time}`;
}

const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function describeHabitReminder(hora: string, dias: number[]): string | null {
  const time = parseHourMinute(hora);
  if (!time) return null;
  if (dias.length === 0) return 'Elige al menos un día activo para que suene.';
  const clock = at('2000-01-01', time.hour, time.minute)
    .toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  if (dias.length === 7) return `Sonará todos los días, ${clock}`;
  // De lunes a domingo, como se lee una semana.
  const names = [...dias].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DAY_NAMES[d]);
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
  return `Sonará cada ${list}, ${clock}`;
}

export function describeTaskReminder(task: TaskTiming, previous?: TaskTiming, now: Date = new Date()): string | null {
  const time = parseHourMinute(task.recordatorioHora);
  const date = taskReminderDate(withReminderDate(task, previous, now));
  if (!time || !date) return null;
  const when = at(date, time.hour, time.minute);
  return when > now
    ? `Sonará una sola vez: ${formatFire(when)}`
    : `Ya pasó (${formatFire(when)}): no volverá a sonar.`;
}
