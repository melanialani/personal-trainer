import { useEffect, useState } from 'react';
import { PLUG_RATINGS } from '../../data/electricity';
import {
  applianceToDraft,
  createEmptyApplianceDraft,
  draftToAppliance,
  validateAppliance,
  type ApplianceDraft,
} from '../../lib/electricity';
import { createId } from '../../lib/id';
import { Field, NumberInput, Segmented, Select, TextInput } from '../../shared/components/FormFields';
import { Modal } from '../../shared/components/Modal';
import { ModalActions } from '../../shared/components/ModalActions';
import { useToast } from '../../shared/components/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { Appliance, UsageMode } from '../../types';

const MODE_OPTIONS: { value: UsageMode; label: string }[] = [
  { value: 'minutes', label: 'Minutes a day' },
  { value: 'measured', label: 'Measured kWh' },
];

const PLUG_OPTIONS = PLUG_RATINGS.map((amps) => ({
  value: String(amps),
  label: amps === 0 ? 'Straight into the wall' : `Smart plug / extension ${amps} A`,
}));

interface ApplianceModalProps {
  isOpen: boolean;
  appliance?: Appliance | null;
  onClose: () => void;
}

export const ApplianceModal = ({ isOpen, appliance, onClose }: ApplianceModalProps) => {
  const { update } = useAppData();
  const showToast = useToast();
  const [draft, setDraft] = useState<ApplianceDraft>(createEmptyApplianceDraft);
  const [isTouched, setIsTouched] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(appliance ? applianceToDraft(appliance) : createEmptyApplianceDraft());
    setIsTouched(false);
    // Only reset when the modal opens.
  }, [isOpen]);

  const errors = validateAppliance(draft);
  const isValid = Object.keys(errors).length === 0;
  // Empty required fields show their message only after Save was tried; out-of-range values show at once.
  const shown = (key: keyof ApplianceDraft) => {
    const error = errors[key];
    if (!error) return undefined;
    const isEmpty = draft[key] === '' || (key === 'name' && !draft.name.trim());
    return isEmpty && !isTouched ? undefined : error;
  };

  const set = <K extends keyof ApplianceDraft>(key: K, value: ApplianceDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const handleSave = () => {
    setIsTouched(true);
    if (!isValid) return;
    const next = draftToAppliance(draft, appliance?.id ?? createId());
    update((current) => {
      const list = current.home.appliances;
      const appliances = appliance ? list.map((item) => (item.id === appliance.id ? next : item)) : [...list, next];
      return { ...current, home: { ...current.home, appliances } };
    });
    showToast(appliance ? 'Appliance updated' : 'Appliance added');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      title={appliance ? 'Edit appliance' : 'Add appliance'}
      description="The watts are on the sticker of the appliance. For the best numbers, use the kWh a smart plug measured."
      size="sm"
      onClose={onClose}
      footer={<ModalActions onCancel={onClose} onSave={handleSave} />}
    >
      <div className="space-y-4">
        <Field label="Name" required error={shown('name')}>
          <TextInput value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Water heater, AC bedroom" aria-label="Appliance name" autoFocus />
        </Field>
        <Field label="Power" required error={shown('watts')} hint="Rated watts on the sticker, e.g. 2400 W.">
          <NumberInput value={draft.watts} onValueChange={(value) => set('watts', value)} suffix="W" className="text-right tabular-nums" aria-label="Watts" />
        </Field>
        <Field label="How you know the use" isGroup>
          <Segmented value={draft.usageMode} options={MODE_OPTIONS} onChange={(value) => set('usageMode', value)} />
        </Field>
        {draft.usageMode === 'minutes' ? (
          <Field label="Minutes at full power a day" required error={shown('minutesPerDay')} hint="Average over a normal day, e.g. 20 for two 10-minute showers.">
            <NumberInput value={draft.minutesPerDay} onValueChange={(value) => set('minutesPerDay', value)} suffix="min" className="text-right tabular-nums" aria-label="Minutes a day" />
          </Field>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="kWh measured" required error={shown('measuredKwh')}>
              <NumberInput value={draft.measuredKwh} onValueChange={(value) => set('measuredKwh', value)} step={0.01} suffix="kWh" className="text-right tabular-nums" aria-label="kWh measured" />
            </Field>
            <Field label="Over how many days" required error={shown('measuredDays')}>
              <NumberInput value={draft.measuredDays} onValueChange={(value) => set('measuredDays', value)} suffix="days" className="text-right tabular-nums" aria-label="Days measured" />
            </Field>
          </div>
        )}
        <Field label="Minutes of one use (optional)" error={shown('minutesPerUse')} hint="Shows the cost of one use, e.g. 10 for one shower.">
          <NumberInput value={draft.minutesPerUse} onValueChange={(value) => set('minutesPerUse', value)} suffix="min" className="text-right tabular-nums" aria-label="Minutes of one use" />
        </Field>
        <Field label="Plugged into">
          <Select value={String(draft.plugAmps)} options={PLUG_OPTIONS} onValueChange={(value) => set('plugAmps', Number(value))} aria-label="Plugged into" />
        </Field>
        <Field label="Note (optional)">
          <TextInput value={draft.note} onChange={(e) => set('note', e.target.value)} placeholder="e.g. smart plug reading Jan–Dec" aria-label="Note" />
        </Field>
      </div>
    </Modal>
  );
};
