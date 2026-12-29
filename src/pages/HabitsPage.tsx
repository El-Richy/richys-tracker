import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useHabits } from '../hooks/useHabits';
import { HabitCard } from '../components/HabitCard';
import { HabitForm, type HabitFormData } from '../components/HabitForm';
import { AddButton } from '../components/ui/AddButton';
import { EmptyState } from '../components/ui/EmptyState';
import type { Habit } from '../types';
import { useOverlayHistory } from '../lib/overlayHistory';

export function HabitsPage() {
  const {
    isLoading,
    createHabit,
    editHabit,
    deleteHabit,
    toggleCheck,
    toggleSubtask,
    addSubtask,
    getLogForHabit,
    sortedHabits,
  } = useHabits();

  /** null: hoja cerrada. 'new': hábito nuevo. */
  const [sheet, setSheet] = useState<Habit | 'new' | null>(null);
  const close = () => setSheet(null);
  useOverlayHistory(sheet !== null, close);

  const editing = sheet === 'new' ? null : sheet;

  function handleSubmit(data: HabitFormData) {
    if (editing) editHabit(editing.id, data);
    else createHabit(data);
    close();
  }

  return (
    <div className="page page-add">
      <header data-enter className="mb-[22px]">
        <h1>Hábitos</h1>
        <p className="mt-1.5 text-text-secondary">
          {sortedHabits.length === 0 ? 'Crea el primero para empezar' : 'Toca uno para cambiarlo'}
        </p>
      </header>

      {isLoading && sortedHabits.length === 0 && (
        <p className="py-12 text-center text-text-secondary">Cargando hábitos…</p>
      )}

      {!isLoading && sortedHabits.length === 0 && (
        <EmptyState icon="lazo" title="No tienes hábitos todavía" hint="Toca + para crear uno. Cada hábito es una brasa de tu fogata." />
      )}

      <ul className="grid gap-2.5">
        <AnimatePresence initial={false}>
          {sortedHabits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              log={getLogForHabit(habit.id)}
              onToggleCheck={() => toggleCheck(habit.id)}
              onToggleSubtask={(subtaskId) => toggleSubtask(habit.id, subtaskId)}
              onAddSubtask={(name) => addSubtask(habit.id, name)}
              onEdit={() => setSheet(habit)}
            />
          ))}
        </AnimatePresence>
      </ul>

      <AddButton label="Nuevo hábito" onClick={() => setSheet('new')} />

      <AnimatePresence>
        {sheet && (
          <HabitForm
            key={editing?.id ?? 'new'}
            habit={editing}
            doneToday={editing ? getLogForHabit(editing.id)?.completado : false}
            onSubmit={handleSubmit}
            onClose={close}
            onDelete={editing ? () => { deleteHabit(editing.id); close(); } : undefined}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
