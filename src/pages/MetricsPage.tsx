import { useState, useMemo } from 'react';
import { Icon } from '../components/ui/Icon';
import { Segmented } from '../components/ui/Segmented';
import { useChartData } from '../hooks/useChartData';
import { useToday } from '../hooks/useToday';
import { useHabitStore } from '../store';
import { subtractDays } from '../utils/dateUtils';
import { DaySummary } from '../components/metrics/DaySummary';
import { WeeklyChart } from '../components/metrics/WeeklyChart';
import { MonthlyChart } from '../components/metrics/MonthlyChart';
import { StreakList } from '../components/metrics/StreakList';
import { BadgeGrid } from '../components/metrics/BadgeGrid';

type ChartView = 'semanal' | 'mensual';

const VIEWS = [
  { value: 'semanal', label: 'Semana' },
  { value: 'mensual', label: 'Mes' },
] as const;

interface MetricsPageProps {
  onBack?: () => void;
}

/**
 * Pantalla de métricas — KPIs, gráficos, rachas y badges.
 */
export function MetricsPage({ onBack }: MetricsPageProps) {
  const { weeklyData, monthlyData, habitColors, resumenHoy } = useChartData();
  const pointEntries = useHabitStore((s) => s.pointEntries);
  const [chartView, setChartView] = useState<ChartView>('semanal');

  const logs = useHabitStore((s) => s.logs);
  const today = useToday();

  // Mejora 5: Mapa de calor de los últimos 35 días (5 semanas completas)
  const heatmapData = useMemo(() => {
    return Array.from({ length: 35 }, (_, i) => {
      const dateStr = subtractDays(today, 34 - i);
      const dayLogs = logs.filter((l) => l.fecha === dateStr && l.completado);
      return {
        count: dayLogs.length,
        dateStr,
      };
    });
  }, [logs, today]);

  const maxCount = useMemo(() => {
    return Math.max(...heatmapData.map((d: { count: number }) => d.count), 1);
  }, [heatmapData]);

  // Últimas 5 entradas de puntos (más recientes primero)
  const recentPoints = useMemo(() => {
    return [...pointEntries]
      .sort((a, b) => (a.fecha > b.fecha ? -1 : 1))
      .slice(0, 5);
  }, [pointEntries]);

  return (
    <div className="page space-y-5">
      <header>
        {onBack && (
          <button type="button" onClick={onBack} className="-ml-2 -mt-2 mb-2 flex min-h-11 items-center gap-1 pr-3 font-medium text-accent-soft">
            <Icon name="abrir" className="h-5 w-5 rotate-180" /> Ajustes
          </button>
        )}
        <h1>Métricas</h1>
      </header>

      <DaySummary resumenHoy={resumenHoy} />

      <Segmented label="Periodo" options={VIEWS} value={chartView} onChange={setChartView} />

      {chartView === 'semanal' ? (
        <WeeklyChart data={weeklyData} habitColors={habitColors} />
      ) : (
        <MonthlyChart data={monthlyData} />
      )}

      <section className="card p-4">
        <h2 className="text-lg">Últimos 35 días</h2>
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {heatmapData.map((day) => {
            const intensity = day.count / maxCount;
            const color = day.count === 0
              ? 'bg-white/[.07]'
              : intensity <= 0.3 ? 'bg-accent/25' : intensity <= 0.6 ? 'bg-accent/55' : 'bg-accent';
            return (
              <div
                key={day.dateStr}
                className={`aspect-square rounded-full transition-colors duration-500 ${color}`}
                title={`${day.dateStr}: ${day.count} hábitos`}
              />
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-end gap-2 text-[13px] text-text-secondary">
          Menos
          {['bg-white/[.07]', 'bg-accent/25', 'bg-accent/55', 'bg-accent'].map((color) => (
            <span key={color} className={`h-2.5 w-2.5 rounded-full ${color}`} />
          ))}
          Más
        </div>
      </section>

      <StreakList />
      <BadgeGrid />

      {recentPoints.length > 0 && (
        <section className="card p-4">
          <h2 className="text-lg">Puntos recientes</h2>
          <ul className="mt-2">
            {recentPoints.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-0 last:pb-0">
                <span className="min-w-0 flex-1 break-words text-text-secondary">{entry.razon}</span>
                <span className={`font-semibold ${entry.puntos >= 0 ? 'text-secondary' : 'text-danger'}`}>
                  {entry.puntos >= 0 ? '+' : ''}{entry.puntos}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
