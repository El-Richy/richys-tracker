import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Check } from './ui/Check';
import { HabitIcon } from './ui/HabitIcon';
import { StreakIndicator } from './StreakIndicator';
import { SubtaskList } from './SubtaskList';
import { useHabitStore } from '../store';
import type { Habit, HabitLog } from '../types';
import { formatClock, formatDays, formatShortDay, habitFires } from '../lib/reminderPlan';
import { getDayOfWeekFromStr, subtractDays } from '../utils/dateUtils';
import { useToday } from '../hooks/useToday';

interface HabitCardProps {
  habit: Habit;
  log: HabitLog | undefined;
  onToggleCheck: () => void;
  onToggleSubtask: (subtaskId: string) => void;
  onAddSubtask: (name: string) => void;
  onEdit: () => void;
}

const LETTERS = 'DLMXJVS';

export function HabitCard({ habit, log, onToggleCheck, onToggleSubtask, onAddSubtask, onEdit }: HabitCardProps) {
  const allLogs = useHabitStore((s) => s.logs);
  const streak = useHabitStore((s) => s.streaks.find((st) => st.habitId === habit.id) ?? null);
  const today = useToday();
  const isChecked = log?.completado ?? false;
  const completedSubtasks = log?.subtareasCompletadas ?? [];
  const [next] = habitFires(habit.recordatorioHora, habit.diasActivos, isChecked, 1);

  const week = useMemo(() => {
    const done = new Set(allLogs.filter((l) => l.habitId === habit.id && l.completado).map((l) => l.fecha));
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = subtractDays(today, 6 - i);
      const weekday = getDayOfWeekFromStr(date);
      return { date, letter: LETTERS[weekday], on: done.has(date), due: habit.diasActivos.includes(weekday) };
    });
    // La cuerda une dos días si ninguno se falló. Los que no tocan no la cortan.
    return days.map((day, i) => {
      const before = days[i - 1];
      return { ...day, linked: before !== undefined && (day.on || !day.due) && (before.on || !before.due) };
    });
  }, [allLogs, habit.id, habit.diasActivos, today]);

  const doneDays = week.filter((day) => day.on).length;

  return (
    <motion.li
      layout="position"
      data-enter
      className="card py-3.5 pl-3.5 pr-2"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-center gap-1">
        <button type="button" className="row-open" onClick={onEdit}>
          <HabitIcon icono={habit.icono} color={habit.color} />
          <span className="min-w-0">
            <span className="row-title">{habit.nombre}<StreakIndicator streak={streak} /></span>
            <span className="row-note">
              {next ? `Próximo aviso: ${formatShortDay(next)}, ${formatClock(next)}` : `${formatDays(habit.diasActivos)}, sin aviso`}
            </span>
          </span>
        </button>
        <Check checked={isChecked} label={habit.nombre} onToggle={onToggleCheck} />
      </div>

      <div className="week" role="img" aria-label={`Últimos siete días: ${doneDays} ${doneDays === 1 ? 'hecho' : 'hechos'}`}>
        {week.map((day) => (
          <span key={day.date}>
            <i className={`${day.on ? 'on' : day.due ? '' : 'off'} ${day.linked ? 'link' : ''}`} />
            {day.letter}
          </span>
        ))}
      </div>

      {habit.subtareas.length > 0 && (
        <div className="mr-2 mt-3 border-t border-border">
          <SubtaskList
            owner={habit.nombre}
            subtareas={habit.subtareas}
            isDone={(subtarea) => completedSubtasks.includes(subtarea.id)}
            onToggle={onToggleSubtask}
            onAdd={onAddSubtask}
          />
        </div>
      )}
    </motion.li>
  );
}
