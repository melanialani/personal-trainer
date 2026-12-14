import { Area, ComposedChart, CartesianGrid, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SimYear } from '../../lib/finance';
import { formatRupiah, formatRupiahCompact } from '../../lib/format';
import { CHART_AXIS, CHART_GRID, CHART_TOOLTIP, COLORS } from '../../shared/theme';

const SERIES_LABELS: Record<string, string> = {
  balance: 'Balance',
  contributed: 'Put in',
  realBalance: "In today's money",
};

export const SavingsChart = ({ years, height = 280 }: { years: SimYear[]; height?: number }) => (
  <ResponsiveContainer width="100%" height={height}>
    <ComposedChart data={years} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
      <CartesianGrid {...CHART_GRID} />
      <XAxis dataKey="year" {...CHART_AXIS} tickFormatter={(year) => `Yr ${year}`} minTickGap={16} />
      <YAxis {...CHART_AXIS} width={72} tickFormatter={(value) => formatRupiahCompact(Number(value))} />
      <Tooltip
        labelFormatter={(label) => `Year ${label}`}
        formatter={(value, name) => [formatRupiah(Number(value)), SERIES_LABELS[String(name)] ?? String(name)]}
        contentStyle={CHART_TOOLTIP.contentStyle}
        labelStyle={CHART_TOOLTIP.labelStyle}
      />
      <Legend formatter={(name) => SERIES_LABELS[String(name)] ?? String(name)} wrapperStyle={{ fontSize: 12 }} />
      <Area type="monotone" dataKey="balance" stroke={COLORS.brandDark} fill={COLORS.brand} fillOpacity={0.18} strokeWidth={2.5} isAnimationActive={false} />
      <Area type="monotone" dataKey="contributed" stroke={COLORS.axis} fill={COLORS.muted} fillOpacity={0.4} strokeWidth={1.5} isAnimationActive={false} />
      <Line type="monotone" dataKey="realBalance" stroke={COLORS.warning} strokeDasharray="5 4" strokeWidth={2} dot={false} isAnimationActive={false} />
    </ComposedChart>
  </ResponsiveContainer>
);
