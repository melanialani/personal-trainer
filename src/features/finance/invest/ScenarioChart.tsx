import { CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SCENARIOS } from '../../../data/investing';
import { formatRupiah, formatRupiahCompact } from '../../../lib/format';
import { CHART_AXIS, CHART_GRID, CHART_TOOLTIP, COLORS, SCENARIO_COLORS } from '../../../shared/theme';

const LABELS: Record<string, string> = {
  contributed: 'Put in',
  ...Object.fromEntries(SCENARIOS.map((s) => [s.id, s.label])),
};

export const ScenarioChart = ({ rows, height = 280 }: { rows: object[]; height?: number }) => (
  <ResponsiveContainer width="100%" height={height}>
    <ComposedChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
      <CartesianGrid {...CHART_GRID} />
      <XAxis dataKey="year" {...CHART_AXIS} tickFormatter={(year) => `Yr ${year}`} minTickGap={16} />
      <YAxis {...CHART_AXIS} width={72} tickFormatter={(value) => formatRupiahCompact(Number(value))} />
      <Tooltip
        labelFormatter={(label) => `Year ${label}`}
        formatter={(value, name) => [formatRupiah(Number(value)), LABELS[String(name)] ?? String(name)]}
        contentStyle={CHART_TOOLTIP.contentStyle}
        labelStyle={CHART_TOOLTIP.labelStyle}
      />
      <Legend formatter={(name) => LABELS[String(name)] ?? String(name)} wrapperStyle={{ fontSize: 12 }} />
      <Line type="monotone" dataKey="contributed" stroke={COLORS.axis} strokeDasharray="4 4" strokeWidth={1.5} dot={false} isAnimationActive={false} />
      {SCENARIOS.map((s) => (
        <Line key={s.id} type="monotone" dataKey={s.id} stroke={SCENARIO_COLORS[s.id]} strokeWidth={s.id === 'base' ? 2.5 : 2} dot={false} isAnimationActive={false} />
      ))}
    </ComposedChart>
  </ResponsiveContainer>
);
