import { Coins, History, Lightbulb, Plus, RefreshCw, Scale, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PRINT_SUGGEST_GRAMS, purchaseCost, summarizeGold } from '../../lib/finance';
import { formatDate, sortByDateDesc } from '../../lib/date';
import { formatGold, formatPercentId, formatRupiah } from '../../lib/format';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { useConfirmDelete } from '../../shared/components/ConfirmProvider';
import { EmptyState } from '../../shared/components/EmptyState';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { RowActions } from '../../shared/components/RowActions';
import { StatTile } from '../../shared/components/StatTile';
import { useAppData } from '../../store/AppDataContext';
import type { GoldPurchase } from '../../types';
import { FinanceDisclaimer } from './FinanceDisclaimer';
import { WhyCard } from './WhyCard';
import { StatMoney } from './StatMoney';
import { GoldPriceModal } from './GoldPriceModal';
import { GoldPurchaseModal } from './GoldPurchaseModal';
import { WorldGoldPriceCard } from './WorldGoldPriceCard';

export const GoldPage = () => {
  const { data, update } = useAppData();
  const confirmDelete = useConfirmDelete();
  const [modalPurchase, setModalPurchase] = useState<GoldPurchase | null | undefined>(undefined);
  const [isPriceOpen, setIsPriceOpen] = useState(false);
  const { goldPurchases, goldBuybackPrice, goldPriceDate } = data.finance;

  const summary = useMemo(() => summarizeGold(goldPurchases, goldBuybackPrice), [goldPurchases, goldBuybackPrice]);
  const sorted = useMemo(() => sortByDateDesc(goldPurchases), [goldPurchases]);
  const gainTone = summary.gain !== null && summary.gain < 0 ? 'rose' : 'emerald';

  const handleDelete = async (purchase: GoldPurchase) => {
    if (!(await confirmDelete(`Gold purchase of ${formatGold(purchase.grams)} on ${formatDate(purchase.date)}`))) return;
    update((current) => ({
      ...current,
      finance: { ...current.finance, goldPurchases: current.finance.goldPurchases.filter((item) => item.id !== purchase.id) },
    }));
  };

  return (
    <>
      <PageHeader
        title="Gold"
        description="Track gold you buy, digital or physical: total grams, average price and what it is worth today."
        actions={
          <>
            <Button variant="secondary" icon={<RefreshCw size={16} />} onClick={() => setIsPriceOpen(true)}>
              Update price
            </Button>
            <Button icon={<Plus size={16} />} onClick={() => setModalPurchase(null)}>
              Add purchase
            </Button>
          </>
        }
      />
      <FinanceDisclaimer />
      <WhyCard page="gold" className="mb-4" />

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatTile
          tone="amber"
          label="Total gold"
          value={formatGold(summary.totalGrams)}
          hint={`Digital ${formatGold(summary.digitalGrams)} · Physical ${formatGold(summary.physicalGrams)}`}
          icon={<Coins />}
        />
        <StatTile
          tone="sky"
          label="Total paid"
          value={<StatMoney value={summary.totalCost} />}
          hint={summary.totalGrams > 0 ? `Average ${formatRupiah(summary.averagePrice)}/g` : 'No purchases yet'}
          icon={<Wallet />}
        />
        <StatTile
          tone="teal"
          label="Worth today"
          value={summary.value === null ? '—' : <StatMoney value={summary.value} />}
          hint={goldBuybackPrice > 0 ? `Buyback ${formatRupiah(goldBuybackPrice)}/g · ${formatDate(goldPriceDate)}` : "Set today's buyback price"}
          icon={<Scale />}
        />
        <StatTile
          tone={gainTone}
          label="Gain / loss"
          value={summary.gain === null ? '—' : <StatMoney value={summary.gain} sign />}
          hint={summary.gainPercent === null ? 'Needs purchases and a price' : `${summary.gainPercent > 0 ? '+' : ''}${formatPercentId(summary.gainPercent)} vs what you paid`}
          icon={summary.gain !== null && summary.gain < 0 ? <TrendingDown /> : <TrendingUp />}
        />
      </div>

      <WorldGoldPriceCard />

      <div className="mt-5 space-y-3">
        {summary.digitalGrams >= PRINT_SUGGEST_GRAMS && (
          <Notice size="sm" icon={<Lightbulb size={14} />}>
            You hold {formatGold(summary.digitalGrams)} of digital gold. Printing part of it as a physical bar removes the dependence on one provider —
            keep the certificate and receipt.
          </Notice>
        )}
        {summary.gain !== null && summary.gain < 0 && (
          <Notice size="sm" icon={<Lightbulb size={14} />}>
            Below what you paid. The gap between buying and buyback prices (about 3–10%) usually takes a while to recover — gold is for 3–5 years
            or longer.
          </Notice>
        )}
      </div>

      <Card title="Purchases" icon={<History />} tone="amber" className="mt-5" bodyClassName="">
        {sorted.length === 0 ? (
          <EmptyState
            icon={<Coins size={22} />}
            title="No gold purchases yet"
            description="Add each purchase (also small monthly top-ups) to see your average price."
            action={<Button onClick={() => setModalPurchase(null)}>Add your first purchase</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-2.5 font-medium sm:px-5">Date</th>
                  <th className="px-3 py-2.5 font-medium">Type</th>
                  <th className="hidden px-3 py-2.5 font-medium md:table-cell">From</th>
                  <th className="px-3 py-2.5 text-right font-medium">Weight</th>
                  <th className="hidden px-3 py-2.5 text-right font-medium sm:table-cell">Price / g</th>
                  <th className="px-3 py-2.5 text-right font-medium">Total</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sorted.map((purchase) => (
                  <tr key={purchase.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-700 sm:px-5">{formatDate(purchase.date)}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={purchase.kind === 'physical' ? 'warning' : 'info'}>{purchase.kind === 'physical' ? 'Physical' : 'Digital'}</Badge>
                    </td>
                    <td className="hidden max-w-[14rem] truncate px-3 py-2.5 text-slate-600 md:table-cell" title={purchase.note}>
                      {purchase.provider || '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{formatGold(purchase.grams)}</td>
                    <td className="hidden px-3 py-2.5 text-right tabular-nums text-slate-600 sm:table-cell">{formatRupiah(purchase.pricePerGram)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{formatRupiah(purchaseCost(purchase))}</td>
                    <td className="px-2 py-2.5 sm:px-5">
                      <RowActions itemLabel="gold purchase" onEdit={() => setModalPurchase(purchase)} onDelete={() => handleDelete(purchase)} className="flex justify-end" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <GoldPurchaseModal isOpen={modalPurchase !== undefined} purchase={modalPurchase} onClose={() => setModalPurchase(undefined)} />
      <GoldPriceModal isOpen={isPriceOpen} onClose={() => setIsPriceOpen(false)} />
    </>
  );
};
