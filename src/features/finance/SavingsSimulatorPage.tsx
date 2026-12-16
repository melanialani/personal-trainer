import { CalendarRange, ChartLine, Coins, Landmark, PiggyBank, Scale, ShieldAlert, SlidersHorizontal, TrendingUp, Wallet } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  budgetSplit,
  compareSavingsRates,
  monthsToReach,
  planEmergencyFund,
  RETURN_PRESETS,
  simulateSavings,
  validateSimulator,
} from '../../lib/finance';
import { formatPercentId, formatRupiah, pluralize } from '../../lib/format';
import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { Chip } from '../../shared/components/Chip';
import { Field, MoneyInput, NumberInput } from '../../shared/components/FormFields';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { StatTile } from '../../shared/components/StatTile';
import { useAppData } from '../../store/AppDataContext';
import type { SavingsSimInputs } from '../../types';
import { FinanceDisclaimer } from './FinanceDisclaimer';
import { WhyCard } from './WhyCard';
import { StatMoney } from './StatMoney';
import { SavingsChart } from './SavingsChart';
import { useFinanceForm } from './useFinanceForm';

const numberClass = 'text-right tabular-nums';

export const SavingsSimulatorPage = () => {
  const { data, update } = useAppData();
  const saved = data.finance.simulator;
  const handleSave = (simulator: SavingsSimInputs) => update((current) => ({ ...current, finance: { ...current.finance, simulator } }));
  const { draft, errors, setField } = useFinanceForm(saved, validateSimulator, handleSave);
  const hasErrors = Object.keys(errors).length > 0;

  const result = useMemo(() => simulateSavings(saved), [saved]);
  const scenarios = useMemo(() => compareSavingsRates(saved), [saved]);
  const split = budgetSplit(saved.monthlyIncome);
  const emergency = planEmergencyFund(data.finance.emergency);
  const emergencyMonths = emergency.target > 0 ? monthsToReach(emergency.target, data.finance.emergency.currentFund, result.firstMonthlySaving) : null;
  const { final } = result;
  const yearsLabel = pluralize(saved.years, 'year');

  return (
    <>
      <PageHeader
        title="Savings Simulator"
        description="If you save a share of your salary every month, how much will you have? Results update as you type."
      />
      <FinanceDisclaimer />
      <WhyCard page="simulator" className="mb-4" />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card title="Your numbers" icon={<SlidersHorizontal />} subtitle="Saved automatically on this device.">
          <div className="space-y-4">
            <Field label="Monthly income (take-home)" required error={errors.monthlyIncome}>
              <MoneyInput value={draft.monthlyIncome} onValueChange={(value) => setField('monthlyIncome', value)} aria-label="Monthly income" />
            </Field>
            <Field label="Save each month" required error={errors.savingsPercent} hint={`= ${formatRupiah(result.firstMonthlySaving)} per month`}>
              <NumberInput
                value={draft.savingsPercent}
                onValueChange={(value) => setField('savingsPercent', value)}
                suffix="%"
                step={1}
                className={numberClass}
                aria-label="Savings percent"
              />
            </Field>
            <Field label="Already saved" required error={errors.startingBalance}>
              <MoneyInput value={draft.startingBalance} onValueChange={(value) => setField('startingBalance', value)} aria-label="Already saved" />
            </Field>
            <Field label="Yearly return (after tax & fees)" required error={errors.annualReturnPercent}>
              <NumberInput
                value={draft.annualReturnPercent}
                onValueChange={(value) => setField('annualReturnPercent', value)}
                suffix="%"
                step={0.5}
                className={numberClass}
                aria-label="Yearly return"
              />
            </Field>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Return presets">
              {RETURN_PRESETS.map((preset) => (
                <Chip key={preset.id} isActive={draft.annualReturnPercent === preset.percent} onClick={() => setField('annualReturnPercent', preset.percent)}>
                  {preset.label} · {formatPercentId(preset.percent)}
                </Chip>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Yearly raise" required error={errors.annualRaisePercent}>
                <NumberInput
                  value={draft.annualRaisePercent}
                  onValueChange={(value) => setField('annualRaisePercent', value)}
                  suffix="%"
                  step={0.5}
                  className={numberClass}
                  aria-label="Yearly raise"
                />
              </Field>
              <Field label="Inflation" required error={errors.inflationPercent}>
                <NumberInput
                  value={draft.inflationPercent}
                  onValueChange={(value) => setField('inflationPercent', value)}
                  suffix="%"
                  step={0.5}
                  className={numberClass}
                  aria-label="Inflation"
                />
              </Field>
            </div>
            <Field label="Years" required error={errors.years}>
              <NumberInput value={draft.years} onValueChange={(value) => setField('years', value)} suffix="yrs" step={1} className={numberClass} aria-label="Years" />
            </Field>
            {hasErrors && (
              <Notice size="sm" icon={<ShieldAlert size={14} />}>
                Fix the highlighted fields. The results still show your last valid numbers.
              </Notice>
            )}
          </div>
        </Card>

        <div className="min-w-0 space-y-5">
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <StatTile tone="teal" label="Saved per month" value={<StatMoney value={result.firstMonthlySaving} />} hint={`${formatPercentId(saved.savingsPercent)} of income, year 1`} icon={<PiggyBank />} />
            <StatTile tone="emerald" label={`After ${yearsLabel}`} value={<StatMoney value={final.balance} />} hint={`You put in ${formatRupiah(final.contributed)}`} icon={<Wallet />} />
            <StatTile tone="amber" label="In today's money" value={<StatMoney value={final.realBalance} />} hint={`After ${formatPercentId(saved.inflationPercent)} yearly inflation`} icon={<Scale />} />
            <StatTile tone="violet" label="Growth from returns" value={<StatMoney value={final.growth} />} hint={`At ${formatPercentId(saved.annualReturnPercent)} a year`} icon={<TrendingUp />} />
          </div>

          <Card title="How it grows" icon={<ChartLine />} tone="emerald">
            <SavingsChart years={result.years} />
          </Card>
        </div>
      </div>

      <Card
        title={`If you save … of your income, after ${yearsLabel}`}
        icon={<Coins />}
        tone="amber"
        subtitle="Same income, raise, return and inflation; only the savings rate changes. Tap Use to try one."
        className="mt-5"
        bodyClassName=""
      >
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 text-right font-medium sm:px-5">Save</th>
                <th className="px-3 py-2.5 text-right font-medium">Per month</th>
                <th className="hidden px-3 py-2.5 text-right font-medium sm:table-cell">Total put in</th>
                <th className="px-3 py-2.5 text-right font-medium">You will have</th>
                <th className="hidden px-3 py-2.5 text-right font-medium md:table-cell">In today's money</th>
                <th className="px-4 py-2.5 sm:px-5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scenarios.map((scenario) => {
                const isCurrent = scenario.savingsPercent === saved.savingsPercent;
                return (
                  <tr key={scenario.savingsPercent} className={isCurrent ? 'bg-brand-50' : 'hover:bg-slate-50'} aria-current={isCurrent ? 'true' : undefined}>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums sm:px-5">{formatPercentId(scenario.savingsPercent)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatRupiah(scenario.monthlySaving)}</td>
                    <td className="hidden px-3 py-2.5 text-right tabular-nums text-slate-600 sm:table-cell">{formatRupiah(scenario.final.contributed)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{formatRupiah(scenario.final.balance)}</td>
                    <td className="hidden px-3 py-2.5 text-right tabular-nums text-slate-600 md:table-cell">{formatRupiah(scenario.final.realBalance)}</td>
                    <td className="px-4 py-2.5 text-right sm:px-5">
                      {isCurrent ? (
                        <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">Current</span>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => setField('savingsPercent', scenario.savingsPercent)} aria-label={`Use ${scenario.savingsPercent}%`}>
                          Use
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="50/30/20 budget" icon={<Landmark />} tone="sky" subtitle="A common starting point for splitting take-home pay.">
          <dl className="divide-y divide-slate-100 text-sm">
            {[
              { label: 'Needs (50%)', note: 'food, rent / mortgage, bills, transport, school', value: split.needs },
              { label: 'Wants (30%)', note: 'eating out, fun, holidays', value: split.wants },
              { label: 'Savings & debt (20%)', note: 'emergency fund, investments, paying off debt', value: split.savings },
            ].map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-3 py-2">
                <dt>
                  <span className="font-medium text-slate-800">{row.label}</span>
                  <span className="block text-xs text-slate-500">{row.note}</span>
                </dt>
                <dd className="text-right font-semibold tabular-nums text-slate-900">{formatRupiah(row.value)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-slate-600">
            {saved.savingsPercent >= 20
              ? `You save ${formatPercentId(saved.savingsPercent)} — at or above the 20% guideline.`
              : `You save ${formatPercentId(saved.savingsPercent)}. Raising it towards 20% (e.g. with every pay rise) makes a big difference over time.`}
          </p>
        </Card>

        <Card title="Emergency fund first" icon={<CalendarRange />} tone="rose">
          {emergency.target > 0 ? (
            <p className="text-sm text-slate-700">
              Your emergency fund target is <strong className="tabular-nums">{formatRupiah(emergency.target)}</strong>.{' '}
              {emergencyMonths === 0
                ? 'It is already full — the monthly savings can go to other goals.'
                : emergencyMonths === null
                  ? 'Set a savings rate above 0% to see when it is full.'
                  : `Putting all ${formatRupiah(result.firstMonthlySaving)} a month into it fills it in about ${pluralize(emergencyMonths, 'month')}.`}
            </p>
          ) : (
            <p className="text-sm text-slate-700">Before investing, build an emergency fund of 3–12 months of expenses.</p>
          )}
          <Link to="/finance/emergency" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">
            {emergency.target > 0 ? 'Open emergency fund' : 'Work out your emergency fund'} →
          </Link>
        </Card>
      </div>

      <Card title="Year by year" icon={<CalendarRange />} tone="violet" className="mt-5" bodyClassName="">
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 text-left font-medium sm:px-5">Year</th>
                <th className="px-3 py-2.5 text-right font-medium">Per month</th>
                <th className="hidden px-3 py-2.5 text-right font-medium sm:table-cell">Put in so far</th>
                <th className="px-3 py-2.5 text-right font-medium">Balance</th>
                <th className="hidden px-4 py-2.5 text-right font-medium sm:table-cell sm:px-5">Today's money</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.years.slice(1).map((row) => (
                <tr key={row.year} className="hover:bg-slate-50">
                  <td className="px-4 py-2 text-slate-700 sm:px-5">{row.year}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatRupiah(row.monthlySaving)}</td>
                  <td className="hidden px-3 py-2 text-right tabular-nums text-slate-600 sm:table-cell">{formatRupiah(row.contributed)}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatRupiah(row.balance)}</td>
                  <td className="hidden px-4 py-2 text-right tabular-nums text-slate-600 sm:table-cell sm:px-5">{formatRupiah(row.realBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
};
