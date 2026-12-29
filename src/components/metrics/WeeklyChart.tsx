import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { WeeklyDataPoint } from '../../hooks/useChartData';
import { colors } from '../../theme/colors';

interface WeeklyChartProps {
  data: WeeklyDataPoint[];
  habitColors: { nombre: string; color: string }[];
}

/**
 * Gráfico de barras apiladas — últimos 7 días.
 * Cada barra muestra qué hábitos se completaron ese día.
 */
export function WeeklyChart({ data, habitColors }: WeeklyChartProps) {
  if (habitColors.length === 0) {
    return (
      <p className="py-8 text-center text-text-secondary">Crea un hábito para ver tu semana</p>
    );
  }

  return (
    <section className="card p-4">
      <h2 className="mb-4 text-lg">Última semana</h2>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} barCategoryGap="20%">
          <CartesianGrid
            stroke={colors.border}
            vertical={false}
          />
          <XAxis
            dataKey="dia"
            tick={{ fill: colors.textSecondary, fontSize: 13 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: colors.textSecondary, fontSize: 13 }}
            axisLine={false}
            tickLine={false}
            width={20}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: colors.bgElevated,
              border: `1px solid ${colors.border}`,
              borderRadius: 16,
              fontSize: 14,
              color: colors.textPrimary,
            }}
            cursor={{ fill: 'rgb(var(--accent-rgb) / 0.06)' }}
          />
          {habitColors.map(({ nombre, color }) => (
            <Bar
              key={nombre}
              dataKey={nombre}
              stackId="habits"
              fill={color}
              radius={3}
              stroke="#1a1411"
              strokeWidth={1.5}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </section>
  );
}
