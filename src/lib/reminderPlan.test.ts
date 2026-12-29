import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Habit, HabitLog, Streak, Task } from '../types';
import {
  describeHabitReminder,
  describeTaskReminder,
  formatDays,
  formatShortDay,
  habitFires,
  nextFire,
  planReminders,
  resolveReminderDate,
  taskNote,
  withReminderDate,
  type Reminder,
} from './reminderPlan.ts';

const NOW = new Date(2026, 11, 29, 9, 0); // martes
const habit = (over: Partial<Habit> = {}): Habit => ({
  id: 'h', nombre: 'Leer', color: '#fff', icono: '📚', recordatorioHora: '14:00', diasActivos: [3],
  diasGracia: 0, creadoEn: '', userId: 'u', subtareas: [], prioridad: 'media', ...over,
});
const task = (over: Partial<Task> = {}): Task => ({
  id: 't', userId: 'u', titulo: 'Cita', completada: false, prioridad: 'media',
  recordatorioHora: '14:00', subtareas: [], creadoEn: '', ...over,
});
const doneToday: HabitLog = { id: 'l', habitId: 'h', fecha: '2026-12-29', completado: true, subtareasCompletadas: [] };
const streak = (rachaActual: number): Streak => ({
  habitId: 'h', rachaActual, rachaMaxima: rachaActual, ultimoCheck: '', estado: 'activa', diasGraciaRestantes: 0,
});
const plan = (over: Partial<Parameters<typeof planReminders>[0]>) =>
  planReminders({ habits: [], logs: [], streaks: [], tasks: [], now: NOW, ...over });

/** Las veces que suena un aviso desde NOW, encadenando igual que el teléfono. */
function fires(reminder: Reminder, max = 4): string[] {
  const out: string[] = [];
  let now = NOW;
  while (out.length < max) {
    const next = nextFire(reminder, now);
    if (!next) break;
    out.push(`${next.getMonth() + 1}-${next.getDate()} ${next.getHours()}h`);
    now = next;
  }
  return out;
}

describe('hábitos', () => {
  it('suena solo en sus días', () => {
    assert.deepEqual(fires(plan({ habits: [habit()] })[0]), ['12-30 14h', '1-6 14h', '1-13 14h', '1-20 14h']);
    assert.deepEqual(
      fires(plan({ habits: [habit({ diasActivos: [2, 5] })] })[0]),
      ['12-29 14h', '1-1 14h', '1-5 14h', '1-8 14h'],
    );
  });

  it('si ya está hecho hoy, espera al siguiente día activo', () => {
    const everyDay = habit({ diasActivos: [0, 1, 2, 3, 4, 5, 6] });
    assert.equal(fires(plan({ habits: [everyDay] })[0])[0], '12-29 14h');
    assert.equal(fires(plan({ habits: [everyDay], logs: [doneToday] })[0])[0], '12-30 14h');
    const tuesdays = habit({ diasActivos: [2] });
    assert.equal(fires(plan({ habits: [tuesdays], logs: [doneToday] })[0])[0], '1-5 14h');
  });

  it('sin días activos no se programa', () => {
    assert.deepEqual(plan({ habits: [habit({ diasActivos: [] })] }), []);
  });

  it('la racha en riesgo avisa una vez y solo si falta hacerlo hoy', () => {
    const h = habit({ recordatorioHora: null, diasActivos: [2] });
    const risk = plan({ habits: [h], streaks: [streak(5)] });
    assert.equal(risk.length, 1);
    assert.deepEqual(fires(risk[0]), ['12-29 22h']);
    assert.deepEqual(plan({ habits: [h], streaks: [streak(5)], logs: [doneToday] }), []);
    assert.deepEqual(plan({ habits: [h], streaks: [streak(0)] }), []);
    assert.deepEqual(plan({ habits: [habit({ recordatorioHora: null })], streaks: [streak(5)] }), []);
  });
});

describe('tareas', () => {
  it('con fecha suena una sola vez, ese día', () => {
    assert.deepEqual(fires(plan({ tasks: [task({ deadline: '2027-01-05' })] })[0]), ['1-5 14h']);
  });

  it('sin fecha suena la próxima vez que llegue la hora', () => {
    assert.equal(resolveReminderDate(task(), NOW), '2026-12-29');
    assert.equal(resolveReminderDate(task({ recordatorioHora: '08:00' }), NOW), '2026-12-30');
    assert.equal(resolveReminderDate(task({ recordatorioHora: '09:00' }), NOW), '2026-12-30');
  });

  it('un aviso que ya sonó no revive al abrir la app ni al cambiar el título', () => {
    const saved = withReminderDate(task(), undefined, NOW);
    const later = new Date(2026, 11, 30, 9, 0);
    assert.deepEqual(plan({ tasks: [saved], now: later }), []);
    const renamed = withReminderDate({ ...saved, titulo: 'Otra' }, saved, later);
    assert.equal(renamed.recordatorioFecha, '2026-12-29');
    const moved = withReminderDate({ ...saved, recordatorioHora: '15:00' }, saved, later);
    assert.equal(moved.recordatorioFecha, '2026-12-30');
  });

  it('ni completadas, ni vencidas, ni con hora inválida', () => {
    assert.deepEqual(plan({ tasks: [
      task({ deadline: '2027-01-05', completada: true }),
      task({ deadline: '2026-12-28' }),
      task({ deadline: '2027-01-05', recordatorioHora: '25:00' }),
      task({ deadline: '2027-01-05', recordatorioHora: '' }),
    ] }), []);
  });
});

describe('textos del formulario', () => {
  it('dice los días o la fecha', () => {
    assert.match(describeHabitReminder('14:00', [3, 1]) ?? '', /cada lunes y miércoles, 2:00/);
    assert.match(describeHabitReminder('14:00', [0, 6]) ?? '', /cada sábado y domingo/);
    assert.match(describeHabitReminder('14:00', [0, 1, 2, 3, 4, 5, 6]) ?? '', /todos los días/);
    assert.match(describeTaskReminder(task({ deadline: '2027-01-05' }), undefined, NOW) ?? '', /una sola vez: martes, 5 de enero/);
    assert.match(describeTaskReminder(task({ deadline: '2026-12-28' }), undefined, NOW) ?? '', /Ya pasó/);
    assert.equal(describeTaskReminder(task({ recordatorioHora: '' }), undefined, NOW), null);
  });
});

describe('textos de las tarjetas', () => {
  it('próximas veces de un hábito: solo sus días, y no hoy si ya está hecho', () => {
    const days = (done: boolean) => habitFires('14:00', [2, 4], done, 3, NOW).map(formatShortDay);
    assert.deepEqual(days(false), ['mar 29 dic', 'jue 31 dic', 'mar 5 ene']);
    assert.deepEqual(days(true), ['jue 31 dic', 'mar 5 ene', 'jue 7 ene']);
    assert.deepEqual(habitFires('14:00', [], false, 3, NOW), []);
    assert.deepEqual(habitFires(null, [2], false, 3, NOW), []);
  });

  it('nombra los días de lunes a domingo', () => {
    assert.equal(formatDays([5, 1, 3]), 'Lun, mié y vie');
    assert.equal(formatDays([0]), 'Dom');
    assert.equal(formatDays([0, 1, 2, 3, 4, 5, 6]), 'Todos los días');
  });

  it('dice qué pasa con el aviso de una tarea', () => {
    const note = (over: Partial<Task>) => taskNote(task(over), NOW);
    assert.match(note({ deadline: '2027-01-05' }).text, /^Avisa una vez: mar 5 ene, 2:00/);
    assert.deepEqual(note({ deadline: '2026-12-28' }), { text: 'Venció el lun 28 dic', late: true });
    assert.match(note({ deadline: '2026-12-29', recordatorioHora: '08:00' }).text, /^Ya avisó: mar 29 dic/);
    assert.equal(note({ deadline: '2026-12-29', recordatorioHora: '' }).text, 'Para hoy, sin aviso');
    assert.equal(note({ recordatorioHora: '' }).text, 'Sin aviso');
    assert.equal(note({ deadline: '2026-12-28', completada: true }).text, 'Hecha');
  });
});
