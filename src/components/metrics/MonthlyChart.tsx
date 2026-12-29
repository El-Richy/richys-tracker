import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { MonthlyDataPoint } from '../../hooks/useChartData';
import { colors } from '../../theme/colors';

interface MonthlyChartProps {
  data: MonthlyDataPoint[];
}

/**
 * Gráfico de área suave — últimos 30 días, % de completitud.
 */
export function MonthlyChart({ data }: MonthlyChartProps) {
  return (
    <section className="card p-4">
      <h2 className="mb-4 text-lg">Últimos 30 días</h2>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="gradientArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--accent-rgb))" stopOpacity={0.3} />
              <stop offset="100%" stopColor="rgb(var(--accent-rgb))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke={colors.border}
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: colors.textSecondary, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            interval={6}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: colors.textSecondary, fontSize: 13 }}
            axisLine={false}
            tickLine={false}
            width={42}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: colors.bgElevated,
              border: `1px solid ${colors.border}`,
              borderRadius: 16,
              fontSize: 14,
              color: colors.textPrimary,
            }}
            formatter={(value: number) => [`${value}%`, 'Completitud']}
          />
          <Area
            type="monotone"
            dataKey="porcentaje"
            stroke="rgb(var(--accent-rgb))"
            strokeWidth={2}
            fill="url(#gradientArea)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </section>
  );
}
