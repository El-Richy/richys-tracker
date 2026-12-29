import { useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAuthStore, useUiStore } from '../store';
import { useHabits } from '../hooks/useHabits';
import { useTasks } from '../hooks/useTasks';
import { useJournal } from '../hooks/useJournal';
import { useTodayProgress } from '../hooks/useTodayProgress';
import { useToday } from '../hooks/useToday';
import { Hearth, type HearthHandle } from '../components/Hearth';
import { HabitForm } from '../components/HabitForm';
import { TaskForm } from '../components/TaskForm';
import { TaskNote } from '../components/TaskNote';
import { JournalDetailModal } from '../components/JournalDetailModal';
import { Check } from '../components/ui/Check';
import { HabitIcon } from '../components/ui/HabitIcon';
import { Icon, type IconName } from '../components/ui/Icon';
import { MoodIcon } from '../components/ui/MoodIcon';
import { type TabId } from '../components/TabBar';
import type { Habit, JournalEntry, Task } from '../types';
import type { QuickAction } from '../store/uiStore';
import { getDayOfWeekFromStr } from '../utils/dateUtils';
import { formatClock, parseHourMinute } from '../lib/reminderPlan';
import { selectionTick } from '../lib/haptics';
import { useOverlayHistory } from '../lib/overlayHistory';

interface HomePageProps {
  onNavigate: (tab: TabId) => void;
}

const QUICK_ACTIONS: { action: QuickAction; label: string; icon: IconName }[] = [
  { action: 'note', label: 'Nota', icon: 'lapiz' },
  { action: 'journal', label: 'Diario', icon: 'libro' },
  { action: 'photo', label: 'Foto', icon: 'camara' },
];

const PRIORITY: Record<string, number> = { alta: 0, media: 1, baja: 2 };
const MAX_TASKS = 4;

function greeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Buenos días';
  if (hour >= 12 && hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

/** "Martes 29 de diciembre" */
function todayTitle(): string {
  const text = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
  return text[0].toUpperCase() + text.slice(1);
}

function fireText(done: number, total: number): { big: string; small: string } {
  if (total === 0) return { big: 'Día libre', small: 'Hoy no te toca ningún hábito' };
  if (done === 0) return { big: `0 de ${total}`, small: 'Marca uno para encenderla' };
  if (done >= total) return { big: 'Día completo', small: 'La fogata queda encendida' };
  const left = total - done;
  return { big: `${done} de ${total}`, small: `Falta${left > 1 ? 'n' : ''} ${left} para el día completo` };
}

function habitNote(habit: Habit, streak: number): string {
  const days = streak > 0 ? `${streak} ${streak === 1 ? 'día' : 'días seguidos'}` : 'Empieza hoy';
  const time = parseHourMinute(habit.recordatorioHora);
  return time ? `${days} · ${formatClock(new Date(2000, 0, 1, time.hour, time.minute))}` : days;
}

type OpenSheet =
  | { kind: 'habit'; habit: Habit }
  | { kind: 'task'; task: Task }
  | { kind: 'entry'; entry: JournalEntry };

export function HomePage({ onNavigate }: HomePageProps) {
  const user = useAuthStore((s) => s.user);
  const openQuickAction = useUiStore((s) => s.openQuickAction);
  const { habits, isLoading, sortedHabits, toggleCheck, getLogForHabit, getStreakForHabit, editHabit, deleteHabit } = useHabits();
  const { tasks, toggleTask, editTask, deleteTask } = useTasks();
  const { getRecuerdoDeHoy } = useJournal();
  const { done, total } = useTodayProgress();
  const weekday = getDayOfWeekFromStr(useToday());
  const hearth = useRef<HearthHandle>(null);

  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const close = () => setSheet(null);
  useOverlayHistory(sheet !== null, close);

  const recuerdo = useMemo(() => getRecuerdoDeHoy(), [getRecuerdoDeHoy]);
  const habitsToday = sortedHabits.filter((habit) => habit.diasActivos.includes(weekday));
  const nextTasks = useMemo(
    () => tasks
      .filter((task) => !task.completada)
      .sort((a, b) => (PRIORITY[a.prioridad] ?? 1) - (PRIORITY[b.prioridad] ?? 1))
      .slice(0, MAX_TASKS),
    [tasks],
  );

  function handleHabit(habit: Habit, isChecked: boolean, button: HTMLButtonElement) {
    if (!isChecked) hearth.current?.spark(button);
    selectionTick();
    void toggleCheck(habit.id);
  }

  return (
    <div className="page">
      <header data-enter className="mb-[22px]">
        <p className="text-text-secondary">{greeting()}{user?.displayName ? `, ${user.displayName}` : ''}</p>
        <h1 className="mt-1.5">{todayTitle()}</h1>
      </header>

      {habits.length === 0 ? (
        !isLoading && (
          <button type="button" data-enter onClick={() => onNavigate('habits')} className="w-full">
            <Hearth lit={0} total={3} className="-mt-3" />
            <span className="mt-1 block font-display text-[26px] font-bold tracking-tight">Prepara tu fogata</span>
            <span className="mt-1 block text-text-secondary">Crea un hábito: cada uno es una brasa</span>
          </button>
        )
      ) : (
        <>
          <div data-enter className="-mt-3 mb-5">
            <Hearth ref={hearth} lit={done} total={total}>
              {(shown) => {
                const text = fireText(shown, total);
                return (
                  <>
                    <p className="font-display text-[40px] font-bold leading-[1.08] tracking-[-.02em]">{text.big}</p>
                    <p className="text-text-secondary" aria-live="polite">{text.small}</p>
                  </>
                );
              }}
            </Hearth>
          </div>

          <ul aria-label="Hábitos de hoy" className="grid gap-2.5">
            {habitsToday.map((habit) => {
              const isChecked = getLogForHabit(habit.id)?.completado ?? false;
              return (
                <li key={habit.id} data-enter className={`card row ${isChecked ? 'card-done' : ''}`}>
                  <button type="button" className="row-open" onClick={() => setSheet({ kind: 'habit', habit })}>
                    <HabitIcon icono={habit.icono} color={habit.color} />
                    <span className="min-w-0">
                      <span className="row-title">{habit.nombre}</span>
                      <span className="row-note">{habitNote(habit, getStreakForHabit(habit.id)?.rachaActual ?? 0)}</span>
                    </span>
                  </button>
                  <Check checked={isChecked} label={habit.nombre} onToggle={(button) => handleHabit(habit, isChecked, button)} />
                </li>
              );
            })}
          </ul>
        </>
      )}

      {nextTasks.length > 0 && (
        <section className="mt-9">
          <div data-enter className="mb-2 flex items-center justify-between">
            <h2>Tareas</h2>
            <button type="button" onClick={() => onNavigate('tasks')} className="-mr-3 min-h-11 px-3 font-medium text-accent-soft">
              Ver todas
            </button>
          </div>
          <ul className="grid gap-2.5">
            {nextTasks.map((task) => (
              <li key={task.id} data-enter className="card row">
                <button type="button" className="row-open" onClick={() => setSheet({ kind: 'task', task })}>
                  <span className="min-w-0">
                    <span className="row-title">{task.titulo}</span>
                    <TaskNote task={task} />
                  </span>
                </button>
                <Check checked={task.completada} label={task.titulo} onToggle={() => { selectionTick(); void toggleTask(task.id); }} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {recuerdo && (
        <section className="mt-9">
          <h2 data-enter className="mb-3.5">Un día como hoy</h2>
          <button type="button" data-enter onClick={() => setSheet({ kind: 'entry', entry: recuerdo })} className="card flex w-full items-start gap-3.5 p-4 text-left">
            <span className="text-secondary">
              {recuerdo.estadoAnimo ? <MoodIcon mood={recuerdo.estadoAnimo} /> : <Icon name="lapiz" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-text-secondary">{new Date(recuerdo.creadoEn).getFullYear()}</span>
              {recuerdo.titulo && <span className="row-title">{recuerdo.titulo}</span>}
              <span className="mt-0.5 line-clamp-2 break-words text-text-secondary">{recuerdo.texto}</span>
            </span>
          </button>
        </section>
      )}

      <section className="mt-9">
        <h2 data-enter className="mb-3.5">Guardar un momento</h2>
        <div data-enter className="grid grid-cols-3 gap-2.5">
          {QUICK_ACTIONS.map(({ action, label, icon }) => (
            <button
              key={action}
              type="button"
              onClick={() => openQuickAction(action)}
              className="card grid min-h-[88px] content-center justify-items-center gap-1.5 font-medium transition-[scale] duration-500 ease-spring active:scale-95"
            >
              <span className="text-accent-soft"><Icon name={icon} className="h-6 w-6" /></span>
              {label}
            </button>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {sheet?.kind === 'habit' && (
          <HabitForm
            key={sheet.habit.id}
            habit={sheet.habit}
            doneToday={getLogForHabit(sheet.habit.id)?.completado}
            onSubmit={(data) => { editHabit(sheet.habit.id, data); close(); }}
            onClose={close}
            onDelete={() => { deleteHabit(sheet.habit.id); close(); }}
          />
        )}
        {sheet?.kind === 'task' && (
          <TaskForm
            key={sheet.task.id}
            task={sheet.task}
            onSubmit={(data) => { editTask(sheet.task.id, data); close(); }}
            onClose={close}
            onDelete={() => { deleteTask(sheet.task.id); close(); }}
          />
        )}
        {sheet?.kind === 'entry' && (
          <JournalDetailModal key={sheet.entry.id} entry={sheet.entry} onClose={close} />
        )}
      </AnimatePresence>
    </div>
  );
}
