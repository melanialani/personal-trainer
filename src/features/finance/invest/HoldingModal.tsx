import { useEffect, useState } from 'react';
import { INSTRUMENTS, INVEST_APPS } from '../../../data/investing';
import { todayKey } from '../../../lib/date';
import { createId } from '../../../lib/id';
import { validateHolding } from '../../../lib/investing';
import { Field, MoneyInput, Select, TextInput } from '../../../shared/components/FormFields';
import { Modal } from '../../../shared/components/Modal';
import { ModalActions } from '../../../shared/components/ModalActions';
import { useToast } from '../../../shared/components/ToastProvider';
import { useAppData } from '../../../store/AppDataContext';
import type { Holding, InstrumentId } from '../../../types';

const INSTRUMENT_OPTIONS = INSTRUMENTS.map((instrument) => ({ value: instrument.id, label: instrument.name }));

const PRODUCT_HINT: Record<InstrumentId, string> = {
  moneyMarket: 'e.g. RD Pasar Uang …',
  bonds: 'e.g. ORI029, SR023, RD Pendapatan Tetap …',
  gold: 'e.g. Tabungan Emas Tring!',
  indexFund: 'e.g. RD Indeks LQ45 …',
  stocks: 'e.g. BBCA',
};

interface HoldingModalProps {
  isOpen: boolean;
  holding?: Holding | null;
  onClose: () => void;
}

/** Add or edit one investment that was actually bought (Finance → Invest → My investments). */
export const HoldingModal = ({ isOpen, holding, onClose }: HoldingModalProps) => {
  const { data, update } = useAppData();
  const showToast = useToast();
  const [date, setDate] = useState(todayKey());
  const [instrument, setInstrument] = useState<InstrumentId>('moneyMarket');
  const [product, setProduct] = useState('');
  const [app, setApp] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [currentValue, setCurrentValue] = useState<number | ''>('');
  const [valueDate, setValueDate] = useState(todayKey());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const last = data.finance.holdings[data.finance.holdings.length - 1];
    setDate(holding?.date ?? todayKey());
    setInstrument(holding?.instrument ?? 'moneyMarket');
    setProduct(holding?.product ?? '');
    setApp(holding?.app ?? last?.app ?? '');
    setAmount(holding?.amount ?? '');
    setCurrentValue(holding && holding.currentValue > 0 ? holding.currentValue : '');
    setValueDate(holding?.valueDate || todayKey());
    setNote(holding?.note ?? '');
    // Only reset when the modal opens.
  }, [isOpen]);

  const today = todayKey();
  const errors = validateHolding({ date, instrument, product, amount, currentValue }, today);
  const valueDateError = currentValue !== '' && currentValue > 0 && (!valueDate || valueDate > today) ? 'Pick a date, not in the future' : undefined;
  const isValid = Object.keys(errors).length === 0 && !valueDateError;
  // Empty required fields only disable Save; a wrong value shows its error right away.
  const show = (error: string | undefined, value: unknown) => (value !== '' ? error : undefined);

  const handleSave = () => {
    if (!isValid) return;
    const hasValue = currentValue !== '' && currentValue > 0;
    const next: Holding = {
      id: holding?.id ?? createId(),
      date,
      instrument,
      product: product.trim(),
      app: app.trim(),
      amount: Number(amount),
      currentValue: hasValue ? Number(currentValue) : 0,
      valueDate: hasValue ? valueDate : '',
      note: note.trim() || undefined,
    };
    update((current) => {
      const list = current.finance.holdings;
      const holdings = holding ? list.map((item) => (item.id === holding.id ? next : item)) : [...list, next];
      return { ...current, finance: { ...current.finance, holdings } };
    });
    showToast(holding ? 'Investment updated' : 'Investment added');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      title={holding ? 'Edit investment' : 'Add investment'}
      description="One purchase or top-up. Gold already logged on the Gold page is counted automatically — don't add it twice."
      size="sm"
      onClose={onClose}
      footer={<ModalActions onCancel={onClose} onSave={handleSave} isSaveDisabled={!isValid} />}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
          <Field label="Date bought" required error={show(errors.date, date)}>
            <TextInput type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} aria-label="Date bought" />
          </Field>
          <Field label="Type" required error={errors.instrument}>
            <Select value={instrument} options={INSTRUMENT_OPTIONS} onValueChange={setInstrument} aria-label="Type" />
          </Field>
        </div>
        <Field label="Product" required error={show(errors.product, product)}>
          <TextInput value={product} onChange={(e) => setProduct(e.target.value)} placeholder={PRODUCT_HINT[instrument]} aria-label="Product" />
        </Field>
        <Field label="App (optional)">
          <TextInput value={app} onChange={(e) => setApp(e.target.value)} list="invest-app-names" placeholder="e.g. Bareksa" aria-label="App" />
          <datalist id="invest-app-names">
            {INVEST_APPS.map((item) => (
              <option key={item.id} value={item.short} />
            ))}
          </datalist>
        </Field>
        <Field label="Money put in" required error={show(errors.amount, amount)}>
          <MoneyInput value={amount} onValueChange={setAmount} aria-label="Money put in" />
        </Field>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
          <Field label="Worth now (optional)" hint="From the app. Empty = same as put in." error={errors.currentValue}>
            <MoneyInput value={currentValue} onValueChange={setCurrentValue} aria-label="Worth now" />
          </Field>
          <Field label="Checked on" error={valueDateError}>
            <TextInput type="date" value={valueDate} max={today} onChange={(e) => setValueDate(e.target.value)} aria-label="Value checked on" />
          </Field>
        </div>
        <Field label="Note (optional)">
          <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. installment 1 of 6" aria-label="Note" />
        </Field>
      </div>
    </Modal>
  );
};
