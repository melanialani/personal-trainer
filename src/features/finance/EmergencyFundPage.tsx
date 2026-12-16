import { Banknote, CalendarClock, Landmark, LifeBuoy, PiggyBank, ShieldAlert, SlidersHorizontal, Target, Wallet } from 'lucide-react';
import { planEmergencyFund, recommendedEmergencyMonths, validateEmergency } from '../../lib/finance';
import { formatPercentId, formatRupiah, pluralize } from '../../lib/format';
import { Card } from '../../shared/components/Card';
import { EmptyState } from '../../shared/components/EmptyState';
import { Checkbox, Field, MoneyInput, Select } from '../../shared/components/FormFields';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { ProgressBar } from '../../shared/components/ProgressBar';
import { StatTile } from '../../shared/components/StatTile';
import { useAppData } from '../../store/AppDataContext';
import type { EmergencyFundInputs } from '../../types';
import { FinanceDisclaimer } from './FinanceDisclaimer';
import { WhyCard } from './WhyCard';
import { StatMoney } from './StatMoney';
import { useFinanceForm } from './useFinanceForm';

const MONTH_CHOICES = [3, 6, 9, 12];

export const EmergencyFundPage = () => {
  const { data, update } = useAppData();
  const saved = data.finance.emergency;
  const handleSave = (emergency: EmergencyFundInputs) => update((current) => ({ ...current, finance: { ...current.finance, emergency } }));
  const { draft, errors, setField } = useFinanceForm(saved, validateEmergency, handleSave);
  const plan = planEmergencyFund(saved);
  const recommended = recommendedEmergencyMonths(draft);
  const hasErrors = Object.keys(errors).length > 0;

  const monthOptions = [
    { value: '0', label: `Recommended (${recommended} months)` },
    ...MONTH_CHOICES.map((months) => ({ value: String(months), label: `${months} months` })),
  ];

  return (
    <>
      <PageHeader
        title="Emergency Fund"
        description="Money for job loss, illness or urgent repairs: how much you need, where to keep it and when it is full."
      />
      <FinanceDisclaimer />
      <WhyCard page="emergency" className="mb-4" />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card title="Your situation" icon={<SlidersHorizontal />} subtitle="Saved automatically on this device.">
          <div className="space-y-4">
            <Field label="Monthly expenses" required error={errors.monthlyExpenses} hint="What you spend in a normal month, not your salary.">
              <MoneyInput value={draft.monthlyExpenses} onValueChange={(value) => setField('monthlyExpenses', value)} aria-label="Monthly expenses" />
            </Field>
            <div className="flex flex-col items-start gap-2">
              <Checkbox label="Only one income in the household" checked={draft.isSingleIncome} onChange={(value) => setField('isSingleIncome', value)} />
              <Checkbox label="Irregular income (freelance, business, commission)" checked={draft.isIrregularIncome} onChange={(value) => setField('isIrregularIncome', value)} />
              <Checkbox label="Children or parents depend on me" checked={draft.hasDependents} onChange={(value) => setField('hasDependents', value)} />
            </div>
            <Field label="Target">
              <Select value={String(draft.targetMonths)} options={monthOptions} onValueChange={(value) => setField('targetMonths', Number(value))} aria-label="Target months" />
            </Field>
            <Field label="Saved so far" required error={errors.currentFund}>
              <MoneyInput value={draft.currentFund} onValueChange={(value) => setField('currentFund', value)} aria-label="Saved so far" />
            </Field>
            <Field label="Add each month" required error={errors.monthlyTopUp}>
              <MoneyInput value={draft.monthlyTopUp} onValueChange={(value) => setField('monthlyTopUp', value)} aria-label="Add each month" />
            </Field>
            {hasErrors && (
              <Notice size="sm" icon={<ShieldAlert size={14} />}>
                Fix the highlighted fields. The results still show your last valid numbers.
              </Notice>
            )}
          </div>
        </Card>

        <div className="min-w-0 space-y-5">
          {plan.target === 0 ? (
            <Card>
              <EmptyState icon={<LifeBuoy size={22} />} title="Enter your monthly expenses" description="The target, progress and where to keep it appear here." />
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <StatTile tone="teal" label="Target" value={<StatMoney value={plan.target} />} hint={`${pluralize(plan.months, 'month')} of expenses${plan.isCustom ? '' : ' (recommended)'}`} icon={<Target />} />
                <StatTile tone="emerald" label="Saved" value={<StatMoney value={saved.currentFund} />} hint={`${formatPercentId(plan.progress * 100, 0)} of the target`} icon={<PiggyBank />} />
                <StatTile tone="rose" label="Still needed" value={<StatMoney value={plan.remaining} />} icon={<Wallet />} />
                <StatTile
                  tone="violet"
                  label="Full in"
                  value={plan.monthsToFull === 0 ? 'Full 🎉' : plan.monthsToFull === null ? '—' : pluralize(plan.monthsToFull, 'month')}
                  hint={plan.monthsToFull === null ? 'Set an amount to add each month' : plan.monthsToFull === 0 ? 'Keep it topped up' : `Adding ${formatRupiah(saved.monthlyTopUp)} a month`}
                  icon={<CalendarClock />}
                />
              </div>

              <Card title="Progress" icon={<Target />} tone="emerald">
                <div className="mb-1 flex justify-between text-xs text-slate-500">
                  <span className="tabular-nums">{formatRupiah(saved.currentFund)}</span>
                  <span className="font-semibold tabular-nums text-slate-800">{formatPercentId(plan.progress * 100, 0)}</span>
                  <span className="tabular-nums">{formatRupiah(plan.target)}</span>
                </div>
                <ProgressBar value={plan.progress} height="h-3" />
                {!plan.isCustom && (
                  <p className="mt-3 text-xs text-slate-500">
                    Recommended: 3 months with two steady incomes, 6 with one income or dependents, 12 with irregular income.
                  </p>
                )}
              </Card>

              <Card title="Where to keep it" icon={<Landmark />} tone="sky" subtitle="Safe and quick to reach — not in stocks, crypto or gold." bodyClassName="">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {[
                      { icon: <Banknote size={16} />, label: 'Cash at home', note: 'About 2 weeks of expenses, in small notes, for outages and emergencies.', value: plan.split.cashAtHome },
                      { icon: <Landmark size={16} />, label: 'Bank savings account', note: 'About 1 month, separate from your salary account. Insured by LPS.', value: plan.split.bank },
                      { icon: <PiggyBank size={16} />, label: 'Money market fund / deposit', note: 'The rest. Ready in 1–2 working days and earns more.', value: plan.split.liquidInvest },
                    ].map((row) => (
                      <tr key={row.label}>
                        <td className="px-4 py-3 sm:px-5">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <span className="text-brand-600 dark:text-brand-400">{row.icon}</span>
                            {row.label}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500">{row.note}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900 sm:px-5">{formatRupiah(row.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  );
};
