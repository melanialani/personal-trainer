import { CalendarHeart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CYCLE_SYMPTOMS, FLOWS } from '../../data/journal';
import { calcCycleStats } from '../../lib/cycle';
import { formatDate, todayKey } from '../../lib/date';
import { createId } from '../../lib/id';
import { periodDayStatus, setPeriodDay } from '../../lib/journal';
import { Card } from '../../shared/components/Card';
import { Chip } from '../../shared/components/Chip';
import { Field, NumberInput, Segmented } from '../../shared/components/FormFields';
import { TextLink } from '../../shared/components/TextLink';
import { useAppData } from '../../store/AppDataContext';
import type { JournalEntry } from '../../types';

interface BodyCardProps {
  entry: JournalEntry;
  change: (patch: (entry: JournalEntry) => JournalEntry) => void;
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);

/**
 * Period, symptoms and weight for the day. Period days are written to the Cycle log and the weight to the Weight log
 * (each kept in one place), so both pages and their charts show them.
 */
export const BodyCard = ({ entry, change }: BodyCardProps) => {
  const { data, update, upsert } = useAppData();
  const day = entry.date;
  const isFuture = day > todayKey();
  const showCycle = data.profile?.sex !== 'male';
  const { averagePeriod } = calcCycleStats(data.periods);
  const status = periodDayStatus(data.periods, day, averagePeriod);
  const isPeriod = status.kind !== 'none';

  const storedWeight = data.weights.find((item) => item.date === day);
  const [weight, setWeight] = useState<number | ''>(storedWeight?.weightKg ?? '');
  useEffect(() => setWeight(storedWeight?.weightKg ?? ''), [storedWeight?.weightKg, day]);
  const isWeightInvalid = weight !== '' && (weight < 30 || weight > 300);

  const saveWeight = () => {
    if (weight === '' || isWeightInvalid || isFuture || weight === storedWeight?.weightKg) return;
    // One weigh-in per day, like the Weight log: the same date is updated.
    upsert('weights', { ...storedWeight, id: storedWeight?.id ?? createId(), date: day, weightKg: weight });
  };

  const setPeriod = (value: boolean) =>
    update((current) => ({ ...current, periods: setPeriodDay(current.periods, day, value, averagePeriod, createId) }));

  return (
    <Card title={showCycle ? 'Tubuhku' : 'Berat badan'} icon={<CalendarHeart />} tone="pink">
      <div className="space-y-4">
        {showCycle && (
          <>
            <Field
              isGroup
              label="Mens hari ini?"
              hint={
                status.kind === 'logged' && status.isInterior
                  ? `Part of the period ${formatDate(status.entry.date)} – ${formatDate(status.entry.endDate!)}. Edit it on the Cycle page.`
                  : status.kind === 'ongoing'
                    ? 'Ongoing period (no end logged yet).'
                    : undefined
              }
            >
              <Segmented
                value={isPeriod ? 'yes' : 'no'}
                options={[
                  { value: 'no', label: 'Tidak' },
                  { value: 'yes', label: 'Ya' },
                ]}
                onChange={(value) => {
                  if (isFuture) return;
                  if (value === 'no' && status.kind === 'logged' && status.isInterior) return;
                  setPeriod(value === 'yes');
                }}
              />
            </Field>
            {isFuture && <p className="text-xs text-slate-500">Future days cannot be marked yet.</p>}
            {isPeriod && (
              <Field isGroup label="Banyaknya">
                <div className="flex flex-wrap gap-1.5">
                  {FLOWS.map((flow) => (
                    <Chip key={flow.value} isActive={entry.flow === flow.value} onClick={() => change((current) => ({ ...current, flow: current.flow === flow.value ? undefined : flow.value }))}>
                      {flow.label}
                    </Chip>
                  ))}
                </div>
              </Field>
            )}
            <Field isGroup label="Yang dirasakan tubuh (PMS / mens)">
              <div className="flex flex-wrap gap-1.5">
                {CYCLE_SYMPTOMS.map((symptom) => (
                  <Chip key={symptom.id} isActive={entry.symptoms.includes(symptom.id)} onClick={() => change((current) => ({ ...current, symptoms: toggle(current.symptoms, symptom.id) }))}>
                    {symptom.label}
                  </Chip>
                ))}
              </div>
            </Field>
          </>
        )}
        <Field
          label="Berat badan"
          error={isWeightInvalid ? 'Enter a weight between 30 and 300 kg' : isFuture && weight !== '' ? 'Future days cannot be logged' : undefined}
          hint={storedWeight ? 'Saved to your Weight log.' : 'Saved to your Weight log when you leave the field.'}
        >
          <NumberInput value={weight} step={0.1} onValueChange={setWeight} onBlur={saveWeight} suffix="kg" disabled={isFuture} />
        </Field>
        <p className="text-xs text-slate-500">
          See the <TextLink to="/cycle">Cycle</TextLink> and <TextLink to="/weight">Weight log</TextLink> pages for charts and predictions.
        </p>
      </div>
    </Card>
  );
};
