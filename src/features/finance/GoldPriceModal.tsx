import { useEffect, useState } from 'react';
import { isInRange, LIMITS } from '../../lib/finance';
import { todayKey } from '../../lib/date';
import { Field, MoneyInput } from '../../shared/components/FormFields';
import { Modal } from '../../shared/components/Modal';
import { ModalActions } from '../../shared/components/ModalActions';
import { useToast } from '../../shared/components/ToastProvider';
import { useAppData } from '../../store/AppDataContext';

/** Today's buyback price per gram, typed from the provider's app or website (there is no free, reliable price feed). */
export const GoldPriceModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const { data, update } = useAppData();
  const showToast = useToast();
  const [price, setPrice] = useState<number | ''>('');

  useEffect(() => {
    if (isOpen) setPrice(data.finance.goldBuybackPrice || '');
    // Only reset when the modal opens.
  }, [isOpen]);

  const error = price === '' ? undefined : isInRange(price, LIMITS.goldPrice) ? undefined : 'Enter Rp 1.000 to Rp 100.000.000 per gram';
  const isValid = price !== '' && !error;

  const handleSave = () => {
    if (!isValid) return;
    update((current) => ({ ...current, finance: { ...current.finance, goldBuybackPrice: Number(price), goldPriceDate: todayKey() } }));
    showToast('Gold price updated');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      title="Today's gold price"
      description="Use the buyback price (what you would get when selling), not the buying price — that shows what your gold is really worth."
      size="sm"
      onClose={onClose}
      footer={<ModalActions onCancel={onClose} onSave={handleSave} isSaveDisabled={!isValid} />}
    >
      <Field label="Buyback price per gram" required error={error} hint="From your gold app, Pegadaian or Logam Mulia website.">
        <MoneyInput value={price} onValueChange={setPrice} aria-label="Buyback price per gram" autoFocus />
      </Field>
    </Modal>
  );
};
