import { Globe, RefreshCw } from 'lucide-react';
import { todayKey } from '../../lib/date';
import { formatIdNumber, formatRupiah } from '../../lib/format';
import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { Notice } from '../../shared/components/Notice';
import { useToast } from '../../shared/components/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import { useWorldGoldPrice } from './useWorldGoldPrice';

const formatTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Today's international gold price in rupiah per gram, with a button to use it as the buyback estimate. */
export const WorldGoldPriceCard = () => {
  const { update } = useAppData();
  const showToast = useToast();
  const { price, isLoading, hasError, refresh } = useWorldGoldPrice();

  const handleUse = () => {
    if (!price) return;
    update((current) => ({ ...current, finance: { ...current.finance, goldBuybackPrice: price.pricePerGram, goldPriceDate: todayKey() } }));
    showToast('World price used as today’s price');
  };

  return (
    <Card
      title="World gold price today"
      icon={<Globe />}
      tone="amber"
      subtitle="International spot price. Antam's selling price is usually higher; buyback is usually close to it."
      className="mt-5"
      action={
        <Button size="sm" variant="ghost" icon={<RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />} onClick={refresh} disabled={isLoading} aria-label="Refresh world gold price">
          Refresh
        </Button>
      }
    >
      {price ? (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-2xl font-bold tabular-nums text-slate-900" data-testid="world-gold-price">
              ≈ {formatRupiah(price.pricePerGram)}
              <span className="ml-1 text-sm font-medium text-slate-500">/ g</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              US${formatIdNumber(price.usdPerOunce, 2)}/oz × Rp {formatIdNumber(price.usdToIdr, 0)}/US$ · updated {formatTime(price.priceUpdatedAt)} · gold-api.com,
              ECB rate via Frankfurter
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={handleUse}>
            Use as today's price
          </Button>
        </div>
      ) : (
        !hasError && <p className="text-sm text-slate-500">{isLoading ? 'Loading the world price…' : 'No price yet.'}</p>
      )}
      {hasError && (
        <Notice size="sm" className={price ? 'mt-3' : ''}>
          {price
            ? 'Could not refresh the price (offline or the service is busy). Showing the last price loaded on this device.'
            : "Could not load the world price (offline or the service is busy). You can still enter today's price with Update price."}
        </Notice>
      )}
    </Card>
  );
};
