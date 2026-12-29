import { useHabitStore } from '../../store';
import type { useChartData } from '../../hooks/useChartData';
import { Icon, type IconName } from '../ui/Icon';

interface DaySummaryProps {
  resumenHoy: ReturnType<typeof useChartData>['resumenHoy'];
}

/** Hoy, la racha activa más larga y los puntos. */
export function DaySummary({ resumenHoy }: DaySummaryProps) {
  const streaks = useHabitStore((s) => s.streaks);
  const totalPoints = useHabitStore((s) => s.totalPoints);
  const longest = streaks.reduce((max, s) => Math.max(max, s.rachaActual), 0);

  const cards: { icon: IconName; value: string; label: string }[] = [
    { icon: 'sol', value: `${resumenHoy.completadosHoy}/${resumenHoy.totalHoy}`, label: 'hoy' },
    { icon: 'llama', value: String(longest), label: longest === 1 ? 'día seguido' : 'días seguidos' },
    { icon: 'estrella', value: String(totalPoints), label: 'puntos' },
  ];

  return (
    <div className="grid grid-cols-3 gap-2.5">
      {cards.map((card) => (
        <div key={card.icon} className="card px-3.5 py-4">
          <span className="text-accent-soft"><Icon name={card.icon} /></span>
          <p className="mt-2 font-display text-[26px] font-bold leading-tight tracking-tight">{card.value}</p>
          <p className="text-sm leading-tight text-text-secondary">{card.label}</p>
        </div>
      ))}
    </div>
  );
}
