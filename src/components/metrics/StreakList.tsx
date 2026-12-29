import { useHabitStore } from '../../store';
import { HabitIcon } from '../ui/HabitIcon';

/** Racha actual y récord de cada hábito. */
export function StreakList() {
  const habits = useHabitStore((s) => s.habits);
  const streaks = useHabitStore((s) => s.streaks);

  if (habits.length === 0) return null;

  return (
    <section className="card p-4">
      <h2 className="text-lg">Rachas</h2>
      <ul className="mt-2">
        {habits.map((habit) => {
          const streak = streaks.find((s) => s.habitId === habit.id);
          const current = streak?.rachaActual ?? 0;
          return (
            <li key={habit.id} className="flex items-center gap-3.5 border-b border-border py-3 last:border-0 last:pb-0">
              <HabitIcon icono={habit.icono} color={habit.color} />
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium">{habit.nombre}</p>
                <p className="text-sm text-text-secondary">
                  Récord: {streak?.rachaMaxima ?? 0}{streak?.estado === 'en_riesgo' ? ' · Falta hoy' : ''}
                </p>
              </div>
              <span className={`font-display text-2xl font-bold ${current > 0 ? 'text-secondary' : 'text-text-secondary'}`}>{current}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
