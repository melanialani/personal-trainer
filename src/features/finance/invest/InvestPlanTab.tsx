import { ChartLine, Footprints, Layers, PieChart, Table2, Scale, ShieldAlert, SlidersHorizontal, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { INSTRUMENTS, INVEST_APPS, RISK_PROFILES, SCENARIOS, type ScenarioId } from '../../../data/investing';
import { planEmergencyFund } from '../../../lib/finance';
import { formatIdNumber, formatPercentId, formatRupiah, pluralize } from '../../../lib/format';
import {
  allocationOf,
  badYearDrop,
  blendedReturn,
  compareProfiles,
  draftTotal,
  entryPlan,
  INSTRUMENT_IDS,
  type InvestNumbers,
  riskScore,
  scenarioChartRows,
  simulatePortfolio,
  splitAmount,
  validateCustomSplit,
  validateInvest,
} from '../../../lib/investing';
import { Card } from '../../../shared/components/Card';
import { Chip } from '../../../shared/components/Chip';
import { Field, MoneyInput, NumberInput } from '../../../shared/components/FormFields';
import { Notice } from '../../../shared/components/Notice';
import { StatTile } from '../../../shared/components/StatTile';
import { useUrlParam } from '../../../shared/hooks/useUrlState';
import { INSTRUMENT_COLORS } from '../../../shared/theme';
import { useAppData } from '../../../store/AppDataContext';
import type { Allocation, InvestPlanInputs, RiskProfileId } from '../../../types';
import { StatMoney } from '../StatMoney';
import { useFinanceForm } from '../useFinanceForm';
import { AllocationBar } from './AllocationBar';
import { RiskDots } from './RiskDots';
import { ScenarioChart } from './ScenarioChart';

const numberClass = 'text-right tabular-nums';

const PROFILE_LABELS: Record<RiskProfileId, string> = {
  conservative: 'Conservative',
  moderate: 'Moderate',
  aggressive: 'Aggressive',
  custom: 'My own split',
};

const appName = (id: string) => INVEST_APPS.find((app) => app.id === id)?.short ?? id;

export const InvestPlanTab = () => {
  const { data, update } = useAppData();
  const saved = data.finance.invest;
  const save = (next: Partial<InvestPlanInputs>) =>
    update((current) => ({ ...current, finance: { ...current.finance, invest: { ...current.finance.invest, ...next } } }));

  // Memoized on the four fields so changing the profile does not reset what is being typed here.
  const numbers: InvestNumbers = useMemo(
    () => ({ amount: saved.amount, monthlyTopUp: saved.monthlyTopUp, years: saved.years, inflationPercent: saved.inflationPercent }),
    [saved.amount, saved.monthlyTopUp, saved.years, saved.inflationPercent],
  );
  const numbersForm = useFinanceForm(numbers, validateInvest, (next) => save(next));
  const splitForm = useFinanceForm<Allocation>(saved.custom, validateCustomSplit, (custom) => save({ custom }));
  const splitErrors = validateCustomSplit(splitForm.draft);
  const splitTotal = draftTotal(splitForm.draft);

  const [scenarioParam, setScenario] = useUrlParam('scenario', 'base');
  const scenario: ScenarioId = SCENARIOS.some((s) => s.id === scenarioParam) ? (scenarioParam as ScenarioId) : 'base';
  const scenarioInfo = SCENARIOS.find((s) => s.id === scenario)!;

  const allocation = allocationOf(saved);
  const rows = useMemo(() => simulatePortfolio(saved, allocation, scenario), [saved, allocation, scenario]);
  const chartRows = useMemo(() => scenarioChartRows(saved, allocation), [saved, allocation]);
  const comparison = useMemo(() => compareProfiles(saved), [saved]);
  const final = rows[rows.length - 1];
  const start = splitAmount(saved.amount, allocation);
  const drop = badYearDrop(allocation);
  const blended = blendedReturn(allocation, scenario);
  const lowest = chartRows[chartRows.length - 1].pessimistic;
  const highest = chartRows[chartRows.length - 1].optimistic;
  const yearsLabel = pluralize(saved.years, 'year');

  const steps = entryPlan(saved.amount, allocation);
  const emergency = planEmergencyFund(data.finance.emergency);
  const hasNumberErrors = Object.keys(numbersForm.errors).length > 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card title="Your money" icon={<SlidersHorizontal />} subtitle="Saved automatically on this device.">
            <div className="space-y-4">
              <Field label="Money to invest now" required error={numbersForm.errors.amount}>
                <MoneyInput value={numbersForm.draft.amount} onValueChange={(v) => numbersForm.setField('amount', v)} aria-label="Money to invest" />
              </Field>
              <Field label="Add each month (optional)" required error={numbersForm.errors.monthlyTopUp} hint="Split the same way as the money above.">
                <MoneyInput value={numbersForm.draft.monthlyTopUp} onValueChange={(v) => numbersForm.setField('monthlyTopUp', v)} aria-label="Monthly top-up" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Years" required error={numbersForm.errors.years}>
                  <NumberInput value={numbersForm.draft.years} onValueChange={(v) => numbersForm.setField('years', v)} suffix="yrs" step={1} className={numberClass} aria-label="Years" />
                </Field>
                <Field label="Inflation" required error={numbersForm.errors.inflationPercent}>
                  <NumberInput
                    value={numbersForm.draft.inflationPercent}
                    onValueChange={(v) => numbersForm.setField('inflationPercent', v)}
                    suffix="%"
                    step={0.5}
                    className={numberClass}
                    aria-label="Inflation"
                  />
                </Field>
              </div>
              {hasNumberErrors && (
                <Notice size="sm" icon={<ShieldAlert size={14} />}>
                  Fix the highlighted fields. The results still show your last valid numbers.
                </Notice>
              )}
            </div>
          </Card>

          <Card title="Risk profile" icon={<Layers />} tone="violet" subtitle="How much up-and-down you can live with.">
            <div className="space-y-2" role="radiogroup" aria-label="Risk profile">
              {[...RISK_PROFILES, { id: 'custom' as const, label: 'Custom', who: 'Set the shares yourself.', horizon: '' }].map((profile) => {
                const isActive = saved.profile === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => save({ profile: profile.id })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      isActive ? 'border-brand-500 bg-brand-50 shadow-sm' : 'border-slate-200 bg-surface hover:border-brand-300'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-semibold ${isActive ? 'text-brand-700 dark:text-brand-300' : 'text-slate-800'}`}>{PROFILE_LABELS[profile.id]}</span>
                      {profile.horizon && <span className="text-xs text-slate-500">{profile.horizon}</span>}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-600">{profile.who}</span>
                  </button>
                );
              })}
            </div>
          </Card>

          {saved.profile === 'custom' && (
            <Card title="My own split" icon={<PieChart />} tone="pink" subtitle="Shares must add up to 100%.">
              <div className="space-y-3">
                {INSTRUMENT_IDS.map((id) => {
                  const instrument = INSTRUMENTS.find((item) => item.id === id)!;
                  return (
                    <Field key={id} label={instrument.name} required error={splitForm.errors[id]}>
                      <NumberInput
                        value={splitForm.draft[id]}
                        onValueChange={(v) => splitForm.setField(id, v)}
                        suffix="%"
                        step={5}
                        className={numberClass}
                        aria-label={`${instrument.name} share`}
                      />
                    </Field>
                  );
                })}
                <p className={`text-sm font-semibold tabular-nums ${splitErrors.total ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}`} aria-live="polite">
                  Total: {formatPercentId(Math.round(splitTotal * 10) / 10)}
                </p>
                {splitErrors.total && (
                  <Notice size="sm" tone="danger" icon={<ShieldAlert size={14} />}>
                    {splitErrors.total}. The results still use your last split that added up to 100%.
                  </Notice>
                )}
              </div>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Scenario">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Scenario</span>
            {SCENARIOS.map((s) => (
              <Chip key={s.id} isActive={scenario === s.id} onClick={() => setScenario(s.id)}>
                {s.label}
              </Chip>
            ))}
          </div>
          <p className="-mt-3 text-xs text-slate-500">{scenarioInfo.description}</p>

          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <StatTile
              tone="emerald"
              label={`After ${yearsLabel}`}
              value={<StatMoney value={final.balance} />}
              hint={`${scenarioInfo.label} · about ${formatPercentId(blended)} a year · put in ${formatRupiah(final.contributed)}`}
              icon={<Wallet />}
            />
            <StatTile tone="amber" label="In today's money" value={<StatMoney value={final.realBalance} />} hint={`After ${formatPercentId(saved.inflationPercent)} yearly inflation`} icon={<Scale />} />
            <StatTile tone="sky" label="Range of outcomes" value={<span className="block text-base leading-tight sm:text-lg">{formatRupiah(lowest)} – {formatRupiah(highest)}</span>} hint="Pessimistic to optimistic" icon={<TrendingUp />} />
            <StatTile
              tone="rose"
              label="A bad year could cost"
              value={<StatMoney value={-(saved.amount * drop) / 100} />}
              hint={`≈ ${formatPercentId(drop)} drop of your starting money, before it recovers`}
              icon={<TrendingDown />}
            />
          </div>

          <Card title="Your split" icon={<PieChart />} tone="indigo" subtitle={`Risk level ${formatIdNumber(riskScore(allocation), 1)} of 5`} bodyClassName="">
            <div className="px-4 pt-4 sm:px-5">
              <AllocationBar allocation={allocation} />
            </div>
            <div className="overflow-x-auto">
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-2.5 text-left font-medium sm:px-5">Where</th>
                    <th className="px-3 py-2.5 text-right font-medium">Share</th>
                    <th className="px-3 py-2.5 text-right font-medium">Now</th>
                    <th className="px-3 py-2.5 text-right font-medium">After {yearsLabel}</th>
                    <th className="hidden px-4 py-2.5 text-left font-medium md:table-cell sm:px-5">Buy via (examples)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INSTRUMENTS.filter((instrument) => allocation[instrument.id] > 0).map((instrument) => (
                    <tr key={instrument.id} className="hover:bg-slate-50">
                      <td className="min-w-[11rem] px-4 py-2.5 sm:px-5">
                        <span className="flex items-center gap-2 font-medium text-slate-800">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: INSTRUMENT_COLORS[instrument.id] }} aria-hidden="true" />
                          {instrument.name}
                        </span>
                        <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <RiskDots level={instrument.risk} /> {formatPercentId(instrument.returns[scenario])}/yr
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatPercentId(allocation[instrument.id])}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{formatRupiah(start[instrument.id])}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums">{formatRupiah(final.byInstrument[instrument.id])}</td>
                      <td className="hidden px-4 py-2.5 text-xs text-slate-600 md:table-cell sm:px-5">{instrument.apps.slice(0, 3).map(appName).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="How it could grow" icon={<ChartLine />} tone="emerald" subtitle="Three scenarios for the same split. Real markets zig-zag; these lines are smoothed averages.">
            <ScenarioChart rows={chartRows} />
          </Card>
        </div>
      </div>

      <Card
        title={`All three profiles after ${yearsLabel}`}
        icon={<Layers />}
        tone="amber"
        subtitle="Same money and years; only the split changes. Tap a row to use it."
        bodyClassName=""
      >
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 text-left font-medium sm:px-5">Profile</th>
                {SCENARIOS.map((s) => (
                  <th key={s.id} className="px-3 py-2.5 text-right font-medium">
                    {s.label}
                  </th>
                ))}
                <th className="px-4 py-2.5 text-right font-medium sm:px-5">Bad year</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparison.map((row) => {
                const isCurrent = row.profile === saved.profile;
                return (
                  <tr key={row.profile} className={isCurrent ? 'bg-brand-50' : 'hover:bg-slate-50'} aria-current={isCurrent ? 'true' : undefined}>
                    <td className="px-4 py-2.5 sm:px-5">
                      <button type="button" onClick={() => save({ profile: row.profile })} className="text-left font-semibold text-slate-800 hover:underline" aria-label={`Use ${PROFILE_LABELS[row.profile]}`}>
                        {PROFILE_LABELS[row.profile]}
                      </button>
                      <AllocationBar allocation={row.allocation} compact />
                    </td>
                    {row.results.map((result) => (
                      <td key={result.scenario} className="px-3 py-2.5 text-right tabular-nums">
                        <span className="font-semibold">{formatRupiah(result.final.balance)}</span>
                        <span className="block text-xs text-slate-500">≈ {formatPercentId(result.blended)}/yr</span>
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right tabular-nums text-rose-700 sm:px-5 dark:text-rose-300">−{formatPercentId(row.badYearDrop)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="Split of all three profiles"
        icon={<Table2 />}
        tone="violet"
        subtitle={`Share and rupiah for ${formatRupiah(saved.amount)}. Your profile is highlighted.`}
        bodyClassName=""
      >
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm" aria-label="Split of all three profiles">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 text-left font-medium sm:px-5">Where</th>
                {RISK_PROFILES.map((profile) => (
                  <th key={profile.id} className={`px-3 py-2.5 text-right font-medium ${profile.id === saved.profile ? 'bg-brand-50 text-brand-700 dark:text-brand-300' : ''}`}>
                    {PROFILE_LABELS[profile.id]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {INSTRUMENTS.map((instrument) => (
                <tr key={instrument.id}>
                  <td className="px-4 py-2.5 sm:px-5">
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: INSTRUMENT_COLORS[instrument.id] }} aria-hidden="true" />
                      {instrument.short}
                    </span>
                  </td>
                  {RISK_PROFILES.map((profile) => {
                    const share = profile.allocation[instrument.id];
                    return (
                      <td key={profile.id} className={`px-3 py-2.5 text-right tabular-nums ${profile.id === saved.profile ? 'bg-brand-50' : ''}`}>
                        <span className="font-semibold">{formatPercentId(share)}</span>
                        <span className="block text-xs text-slate-500">{share > 0 ? formatRupiah((saved.amount * share) / 100) : '—'}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="px-4 py-2.5 font-medium text-slate-800 sm:px-5">A bad year</td>
                {RISK_PROFILES.map((profile) => (
                  <td key={profile.id} className={`px-3 py-2.5 text-right tabular-nums text-rose-700 dark:text-rose-300 ${profile.id === saved.profile ? 'bg-brand-50' : ''}`}>
                    −{formatPercentId(badYearDrop(profile.allocation))}
                    <span className="block text-xs">{formatRupiah(-(saved.amount * badYearDrop(profile.allocation)) / 100)}</span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="Steps for your split"
        icon={<Footprints />}
        tone="emerald"
        subtitle="How to put each part in. Already have Bareksa, Bibit or Ajaib? Use that account; a new app does not earn more."
        bodyClassName=""
      >
        <ol className="divide-y divide-slate-100" aria-label="Steps for your split">
          {steps.map((step, index) => {
            const instrument = INSTRUMENTS.find((item) => item.id === step.instrument)!;
            const when =
              step.mode === 'now'
                ? 'Buy now, all at once'
                : step.mode === 'wait'
                  ? 'Wait for the next retail bond offer; park it in a money market fund meanwhile'
                  : `${formatRupiah(step.perMonth)} a month for ${pluralize(step.months, 'month')}`;
            return (
              <li key={step.instrument} className="px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="flex items-center gap-2 font-semibold text-slate-900">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs text-slate-700">{index + 1}</span>
                    {instrument.short} · {formatRupiah(step.amount)}
                  </span>
                  <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{when}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{instrument.entry.how}</p>
                <p className="mt-1 text-xs text-slate-500">
                  <strong className="font-semibold text-slate-600">Why:</strong> {instrument.entry.why}
                </p>
                <p className="mt-1 text-xs text-slate-500">Apps (examples): {instrument.apps.map(appName).join(', ')}</p>
              </li>
            );
          })}
        </ol>
        <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-5">
          Bought something? Record it in{' '}
          <Link to="?tab=holdings" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
            My investments
          </Link>{' '}
          to see what is still to buy.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Before you invest" icon={<ShieldAlert />} tone="rose">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
            <li>
              Emergency fund first (3–12 months of expenses, in a savings account or money market fund).{' '}
              {emergency.target > 0 ? (
                emergency.remaining > 0 ? (
                  <strong>You still need {formatRupiah(emergency.remaining)} for yours.</strong>
                ) : (
                  <strong>Yours is full.</strong>
                )
              ) : null}{' '}
              <Link to="/finance/emergency" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
                Emergency fund →
              </Link>
            </li>
            <li>Pay off high-interest debt (credit card, paylater, online loans) before investing.</li>
            <li>Money needed within 1–3 years: money market fund, deposit or retail bonds only — not stocks.</li>
            <li>Only use apps licensed by OJK; check at ojk.go.id or call 157. Promised fixed high returns = scam.</li>
            <li>Rebalance once a year: move money back to your chosen shares after prices moved.</li>
          </ol>
        </Card>
        <Card title="What the numbers mean" icon={<Scale />} tone="sky">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>Yearly returns are long-run averages after typical fees and tax, not promises. Real years swing above and below.</li>
            <li>“A bad year” is a drop seen in past crises (2008, 2013, 2020, 2026). Stocks have fallen 30–50% before recovering.</li>
            <li>No rebalancing is assumed: each part grows on its own.</li>
            <li>Scenario assumptions and sources are in the Instruments and Past 10 years tabs.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
};
