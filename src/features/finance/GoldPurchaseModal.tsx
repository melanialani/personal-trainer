import { useEffect, useState } from 'react';
import { isInRange, LIMITS } from '../../lib/finance';
import { todayKey } from '../../lib/date';
import { formatRupiah } from '../../lib/format';
import { createId } from '../../lib/id';
import { Field, MoneyInput, NumberInput, Segmented, TextInput } from '../../shared/components/FormFields';
import { Modal } from '../../shared/components/Modal';
import { ModalActions } from '../../shared/components/ModalActions';
import { useToast } from '../../shared/components/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { GoldKind, GoldPurchase } from '../../types';

const KIND_OPTIONS: { value: GoldKind; label: string }[] = [
  { value: 'digital', label: 'Digital / online' },
  { value: 'physical', label: 'Physical bar' },
];

interface GoldPurchaseModalProps {
  isOpen: boolean;
  purchase?: GoldPurchase | null;
  onClose: () => void;
}

export const GoldPurchaseModal = ({ isOpen, purchase, onClose }: GoldPurchaseModalProps) => {
  const { data, update } = useAppData();
  const showToast = useToast();
  const [date, setDate] = useState(todayKey());
  const [grams, setGrams] = useState<number | ''>('');
  const [pricePerGram, setPricePerGram] = useState<number | ''>('');
  const [kind, setKind] = useState<GoldKind>('digital');
  const [provider, setProvider] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const last = data.finance.goldPurchases[data.finance.goldPurchases.length - 1];
    setDate(purchase?.date ?? todayKey());
    setGrams(purchase?.grams ?? '');
    setPricePerGram(purchase?.pricePerGram ?? '');
    setKind(purchase?.kind ?? last?.kind ?? 'digital');
    setProvider(purchase?.provider ?? last?.provider ?? '');
    setNote(purchase?.note ?? '');
    // Only reset when the modal opens.
  }, [isOpen]);

  const dateError = !date ? 'Pick a date' : date > todayKey() ? 'Date cannot be in the future' : undefined;
  const gramsError = grams === '' ? undefined : isInRange(grams, LIMITS.grams) ? undefined : 'Enter 0,001 to 100.000 g';
  const priceError = pricePerGram === '' ? undefined : isInRange(pricePerGram, LIMITS.goldPrice) ? undefined : 'Enter Rp 1.000 to Rp 100.000.000 per gram';
  const isValid = !dateError && grams !== '' && !gramsError && pricePerGram !== '' && !priceError;

  const handleSave = () => {
    if (!isValid) return;
    const next: GoldPurchase = {
      id: purchase?.id ?? createId(),
      date,
      grams: Number(grams),
      pricePerGram: Number(pricePerGram),
      kind,
      provider: provider.trim(),
      note: note.trim() || undefined,
    };
    update((current) => {
      const list = current.finance.goldPurchases;
      const goldPurchases = purchase ? list.map((item) => (item.id === purchase.id ? next : item)) : [...list, next];
      return { ...current, finance: { ...current.finance, goldPurchases } };
    });
    showToast(purchase ? 'Purchase updated' : 'Purchase added');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      title={purchase ? 'Edit gold purchase' : 'Add gold purchase'}
      description="Use the price per gram on your receipt or in the app, including any fees."
      size="sm"
      onClose={onClose}
      footer={<ModalActions onCancel={onClose} onSave={handleSave} isSaveDisabled={!isValid} />}
    >
      <div className="space-y-4">
        <Field label="Date" required error={dateError}>
          <TextInput type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} aria-label="Purchase date" />
        </Field>
        <Field label="Type" isGroup>
          <Segmented value={kind} options={KIND_OPTIONS} onChange={setKind} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Weight" required error={gramsError}>
            <NumberInput value={grams} onValueChange={setGrams} step={0.01} suffix="g" className="text-right tabular-nums" aria-label="Grams" autoFocus />
          </Field>
          <Field label="Price per gram" required error={priceError}>
            <MoneyInput value={pricePerGram} onValueChange={setPricePerGram} aria-label="Price per gram" />
          </Field>
        </div>
        {grams !== '' && pricePerGram !== '' && !gramsError && !priceError && (
          <p className="text-right text-sm text-slate-600">
            Total paid <strong className="tabular-nums text-slate-900">{formatRupiah(grams * pricePerGram)}</strong>
          </p>
        )}
        <Field label="Bought from (optional)">
          <TextInput value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="e.g. Pegadaian Digital, Antam Logam Mulia" aria-label="Bought from" />
        </Field>
        <Field label="Note (optional)">
          <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. certificate kept in the safe" aria-label="Note" />
        </Field>
      </div>
    </Modal>
  );
};
