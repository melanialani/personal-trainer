import { formatNumber } from '../../lib/format';
import type { AppData } from '../../types';

/** One row per kind of data, so a user can see what a backup or this browser holds. */
const summarize = (data: AppData): { label: string; value: string }[] => [
  { label: 'Profile', value: data.profile ? data.profile.name || 'Set' : 'Not set' },
  { label: 'Weigh-ins', value: formatNumber(data.weights.length) },
  { label: 'Food diary entries', value: formatNumber(data.foodLog.length) },
  { label: 'Workouts logged', value: formatNumber(data.workoutLog.length) },
  { label: 'Custom foods', value: formatNumber(data.customFoods.length) },
  { label: 'Meal plan', value: data.mealPlan ? `${data.mealPlan.days.length} days` : 'None' },
  { label: 'Workout plan', value: data.workoutPlan ? 'Yes' : 'None' },
  { label: 'Fasts logged', value: formatNumber(data.fasting.sessions.length) },
  { label: 'Periods logged', value: formatNumber(data.periods.length) },
  { label: 'Journal pages', value: formatNumber(data.journal.length) },
  { label: 'Children', value: formatNumber(data.parenting.children.length) },
  { label: 'Gold purchases', value: formatNumber(data.finance.goldPurchases.length) },
  { label: 'Bible highlights & notes', value: formatNumber(Object.keys(data.bible.notes).length) },
];

export const DataSummary = ({ data }: { data: AppData }) => (
  <dl className="divide-y divide-slate-100 text-sm">
    {summarize(data).map((row) => (
      <div key={row.label} className="flex justify-between gap-3 py-2">
        <dt className="text-slate-500">{row.label}</dt>
        <dd className="text-right font-medium text-slate-900">{row.value}</dd>
      </div>
    ))}
  </dl>
);
