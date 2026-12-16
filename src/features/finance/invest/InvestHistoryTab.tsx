import { CalendarRange, ChartLine, History } from 'lucide-react';
import { useMemo } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HISTORY_GUIDES } from '../../../data/investGuides';
import { HISTORY, HISTORY_START } from '../../../data/investing';
import { formatIdNumber, formatPercentId, formatRupiah, formatRupiahCompact } from '../../../lib/format';
import { growthOfTenMillion, type HistoryKey } from '../../../lib/investing';
import { Card } from '../../../shared/components/Card';
import { StatTile } from '../../../shared/components/StatTile';
import { CHART_AXIS, CHART_GRID, CHART_TOOLTIP } from '../../../shared/theme';
import { CareGuideCard } from '../../medicine/CareGuideCard';
import { StatMoney } from '../StatMoney';

const TILE_TONES = ['amber', 'emerald', 'sky', 'rose', 'violet', 'teal'] as const;

const HISTORY_SERIES: { key: HistoryKey; label: string; hint: string; color: string; dashed?: boolean }[] = [
  { key: 'gold', label: 'Gold (Antam)', hint: 'buy price; selling back gets ≈ 10% less', color: '#f59e0b' },
  { key: 'stocks', label: 'Stocks (IHSG)', hint: 'price index only', color: '#10b981' },
  { key: 'deposit', label: 'Deposit (estimate)', hint: '1-year, big bank, after 20% tax', color: '#0ea5e9' },
  { key: 'usd', label: 'US dollar', hint: 'cash dollars, no interest', color: '#f43f5e' },
  { key: 'prices', label: 'Prices (inflation)', hint: 'what the same shopping costs', color: '#8b5cf6', dashed: true },
  { key: 'cash', label: 'Cash at home', hint: 'stays the same, buys less', color: '#94a3b8', dashed: true },
];

/** What Rp 10 juta became in each place over the last 10 years, the yearly data, and the lessons. */
export const InvestHistoryTab = () => {
  const growth = useMemo(() => growthOfTenMillion(), []);
  const last = growth[growth.length - 1];
  const years = last.year - growth[0].year;

  return (
    <div className="space-y-5">
      <Card
        title={`Rp 10 juta at the end of ${HISTORY_START.year}, ${years} years later`}
        icon={<History />}
        tone="emerald"
        subtitle="Past results, not a forecast. Stocks = IHSG price only (dividends of about 2–3% a year come on top)."
      >
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {HISTORY_SERIES.map((series, index) => {
            const value = last[series.key];
            return (
              <StatTile
                key={series.key}
                tone={TILE_TONES[index % TILE_TONES.length]}
                label={series.label}
                value={<StatMoney value={value} />}
                hint={`${value >= 10_000_000 ? '+' : ''}${formatPercentId(((value - 10_000_000) / 10_000_000) * 100, 0)} · ${series.hint}`}
              />
            );
          })}
        </div>
      </Card>

      <Card title="Year by year growth of Rp 10 juta" icon={<ChartLine />} tone="sky">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={growth} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
            <CartesianGrid {...CHART_GRID} />
            <XAxis dataKey="year" {...CHART_AXIS} minTickGap={12} />
            <YAxis {...CHART_AXIS} width={72} tickFormatter={(value) => formatRupiahCompact(Number(value))} />
            <Tooltip
              formatter={(value, name) => [formatRupiah(Number(value)), HISTORY_SERIES.find((s) => s.key === name)?.label ?? String(name)]}
              contentStyle={CHART_TOOLTIP.contentStyle}
              labelStyle={CHART_TOOLTIP.labelStyle}
            />
            <Legend formatter={(name) => HISTORY_SERIES.find((s) => s.key === name)?.label ?? String(name)} wrapperStyle={{ fontSize: 12 }} />
            {HISTORY_SERIES.map((series) => (
              <Line
                key={series.key}
                type="monotone"
                dataKey={series.key}
                stroke={series.color}
                strokeWidth={2}
                strokeDasharray={series.dashed ? '5 4' : undefined}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card title="The numbers, year by year" icon={<CalendarRange />} tone="violet" subtitle="Year-end values (2026 = mid-December; inflation = November). From BPS, Bank Indonesia, IDX and Antam, via news reports." bodyClassName="">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 text-left font-medium sm:px-5">Year</th>
                <th className="px-3 py-2.5 text-right font-medium">Inflation</th>
                <th className="px-3 py-2.5 text-right font-medium">BI Rate</th>
                <th className="px-3 py-2.5 text-right font-medium">USD/IDR</th>
                <th className="px-3 py-2.5 text-right font-medium">IHSG</th>
                <th className="px-3 py-2.5 text-right font-medium">Gold / g</th>
                <th className="hidden px-4 py-2.5 text-left font-medium lg:table-cell sm:px-5">What happened</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {[HISTORY_START, ...HISTORY].map((row) => (
                <tr key={row.year} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-semibold text-slate-800 sm:px-5">{row.year}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatPercentId(row.inflation, 2)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatPercentId(row.biRate, 2)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatIdNumber(row.usdIdr)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatIdNumber(row.ihsg)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatRupiah(row.goldPerGram)}</td>
                  <td className="hidden min-w-[18rem] px-4 py-2 text-xs text-slate-600 lg:table-cell sm:px-5">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="space-y-4">
        {HISTORY_GUIDES.map((guide) => (
          <CareGuideCard key={guide.id} guide={guide} />
        ))}
      </div>
    </div>
  );
};
