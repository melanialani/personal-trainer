import { Briefcase, Lightbulb, ListChecks, Plus, Scale, Target, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { INSTRUMENTS } from '../../../data/investing';
import { formatDate, sortByDateDesc } from '../../../lib/date';
import { formatPercentId, formatRupiah } from '../../../lib/format';
import { holdingValue, REBALANCE_GAP, summarizeHoldings } from '../../../lib/investing';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { Card } from '../../../shared/components/Card';
import { useConfirmDelete } from '../../../shared/components/ConfirmProvider';
import { EmptyState } from '../../../shared/components/EmptyState';
import { Notice } from '../../../shared/components/Notice';
import { RowActions } from '../../../shared/components/RowActions';
import { StatTile } from '../../../shared/components/StatTile';
import { INSTRUMENT_COLORS } from '../../../shared/theme';
import { useAppData } from '../../../store/AppDataContext';
import type { Holding } from '../../../types';
import { StatMoney } from '../StatMoney';
import { HoldingModal } from './HoldingModal';

const instrumentName = (id: Holding['instrument']) => INSTRUMENTS.find((instrument) => instrument.id === id)!.short;

/** Finance → Invest → My investments: what was actually bought, compared with the plan. */
export const InvestHoldingsTab = () => {
  const { data, update } = useAppData();
  const confirmDelete = useConfirmDelete();
  const [modalHolding, setModalHolding] = useState<Holding | null | undefined>(undefined);
  const { holdings, invest, goldPurchases, goldBuybackPrice } = data.finance;

  const summary = useMemo(
    () => summarizeHoldings(holdings, invest, { purchases: goldPurchases, buybackPrice: goldBuybackPrice }),
    [holdings, invest, goldPurchases, goldBuybackPrice],
  );
  const sorted = useMemo(() => sortByDateDesc(holdings), [holdings]);
  const isEmpty = holdings.length === 0 && summary.goldPageInvested === 0;
  const isFullyIn = summary.toBuy === 0;
  const isLoss = summary.gain < 0;

  const handleDelete = async (holding: Holding) => {
    if (!(await confirmDelete(`${holding.product} (${formatRupiah(holding.amount)}) on ${formatDate(holding.date)}`))) return;
    update((current) => ({
      ...current,
      finance: { ...current.finance, holdings: current.finance.holdings.filter((item) => item.id !== holding.id) },
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button icon={<Plus size={16} />} onClick={() => setModalHolding(null)}>
          Add investment
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatTile tone="sky" label="Put in" value={<StatMoney value={summary.invested} />} hint={`Plan ${formatRupiah(invest.amount)}`} icon={<Wallet />} />
        <StatTile tone="teal" label="Worth now" value={<StatMoney value={summary.value} />} hint="As entered; empty = what you put in" icon={<Scale />} />
        <StatTile
          tone={isLoss ? 'rose' : 'emerald'}
          label="Gain / loss"
          value={<StatMoney value={summary.gain} sign />}
          hint={summary.gainPercent === null ? 'Nothing put in yet' : `${summary.gain > 0 ? '+' : ''}${formatPercentId(summary.gainPercent)} vs put in`}
          icon={isLoss ? <TrendingDown /> : <TrendingUp />}
        />
        <StatTile
          tone="violet"
          label="Still to buy"
          value={<StatMoney value={summary.toBuy} />}
          hint={isFullyIn ? 'The whole plan is in' : 'To reach the plan on My plan'}
          icon={<Target />}
        />
      </div>

      <Card
        title="Plan vs what you hold"
        icon={<ListChecks />}
        tone="violet"
        subtitle={`Plan: ${formatRupiah(invest.amount)} split as on My plan.`}
        bodyClassName=""
      >
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm" aria-label="Plan vs what you hold">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 font-medium sm:px-5">Type</th>
                <th className="px-3 py-2.5 text-right font-medium">Plan</th>
                <th className="px-3 py-2.5 text-right font-medium">Put in</th>
                <th className="px-3 py-2.5 text-right font-medium">Still to buy</th>
                <th className="hidden px-3 py-2.5 text-right font-medium sm:table-cell">Worth now</th>
                <th className="px-4 py-2.5 text-right font-medium sm:px-5">Share now / target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.rows.map((row) => {
                const gap = row.actualPercent - row.targetPercent;
                const isOff = isFullyIn && summary.value > 0 && Math.abs(gap) > REBALANCE_GAP;
                return (
                  <tr key={row.instrument}>
                    <td className="px-4 py-2.5 sm:px-5">
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: INSTRUMENT_COLORS[row.instrument] }} aria-hidden="true" />
                        {instrumentName(row.instrument)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">{formatRupiah(row.planned)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatRupiah(row.invested)}</td>
                    <td className={`px-3 py-2.5 text-right tabular-nums ${row.toBuy > 0 ? 'font-semibold text-slate-900' : 'text-slate-400'}`}>
                      {row.toBuy > 0 ? formatRupiah(row.toBuy) : '—'}
                    </td>
                    <td className="hidden px-3 py-2.5 text-right tabular-nums sm:table-cell">{formatRupiah(row.value)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums sm:px-5">
                      <span className="inline-flex items-center gap-2">
                        {isOff && <Badge tone={gap > 0 ? 'warning' : 'info'}>{gap > 0 ? 'Over' : 'Under'}</Badge>}
                        {formatPercentId(row.actualPercent, 0)} / {formatPercentId(row.targetPercent, 0)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="space-y-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-5">
          {isFullyIn ? (
            <p>
              Once a year, compare the shares. Off by more than {REBALANCE_GAP} points? Put new money into the "Under" parts first; sell from "Over" only if
              needed.
            </p>
          ) : (
            <p>
              Buy the "Still to buy" amounts as shown in <Link to="?tab=plan" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Steps for your split</Link> on My plan.
            </p>
          )}
          {!isFullyIn && summary.overPlan > 0 && (
            <p data-testid="over-plan">
              {formatRupiah(summary.overPlan)} is more than planned in{' '}
              {summary.rows
                .filter((row) => row.invested > row.planned)
                .map((row) => instrumentName(row.instrument))
                .join(', ')}
              . Money parked in a money market fund while waiting for a bond offer? Move it when the offer opens.
            </p>
          )}
          {summary.goldPageInvested > 0 && (
            <p>
              Gold includes {formatRupiah(summary.goldPageInvested)} from the{' '}
              <Link to="/finance/gold" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
                Gold page
              </Link>{' '}
              (worth {formatRupiah(summary.goldPageValue)}{goldBuybackPrice > 0 ? ' at the buyback price' : ', no buyback price set'}).
            </p>
          )}
        </div>
      </Card>

      {summary.value > 0 && isLoss && (
        <Notice size="sm" icon={<Lightbulb size={14} />}>
          Below what you put in. Normal for stocks and gold in a bad year; selling now locks in the loss. Check again in a year, not every week.
        </Notice>
      )}

      <Card title="Purchases" icon={<Briefcase />} tone="sky" bodyClassName="">
        {sorted.length === 0 ? (
          <EmptyState
            icon={<Briefcase size={22} />}
            title={isEmpty ? 'No investments yet' : 'No purchases here yet'}
            description="Add each purchase or monthly top-up (mutual funds, bonds, stocks). Gold bought on the Gold page is already counted."
            action={<Button onClick={() => setModalHolding(null)}>Add your first investment</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-sm" aria-label="Purchases">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-2.5 font-medium sm:px-5">Date</th>
                  <th className="px-3 py-2.5 font-medium">Product</th>
                  <th className="hidden px-3 py-2.5 font-medium md:table-cell">App</th>
                  <th className="px-3 py-2.5 text-right font-medium">Put in</th>
                  <th className="hidden px-3 py-2.5 text-right font-medium sm:table-cell">Worth now</th>
                  <th className="px-4 py-2.5 sm:px-5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sorted.map((holding) => (
                  <tr key={holding.id}>
                    <td className="px-4 py-2.5 text-slate-700 sm:px-5">{formatDate(holding.date)}</td>
                    <td className="px-3 py-2.5">
                      <span className="block font-medium text-slate-900">{holding.product}</span>
                      <span className="block text-xs text-slate-500">
                        {instrumentName(holding.instrument)}
                        {holding.note ? ` · ${holding.note}` : ''}
                      </span>
                    </td>
                    <td className="hidden px-3 py-2.5 text-slate-600 md:table-cell">{holding.app || '—'}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatRupiah(holding.amount)}</td>
                    <td className="hidden px-3 py-2.5 text-right tabular-nums sm:table-cell">
                      {formatRupiah(holdingValue(holding))}
                      <span className="block text-xs text-slate-500">{holding.valueDate ? formatDate(holding.valueDate) : 'not checked'}</span>
                    </td>
                    <td className="px-4 py-2.5 sm:px-5">
                      <RowActions
                        itemLabel={`investment ${holding.product}`}
                        onEdit={() => setModalHolding(holding)}
                        onDelete={() => handleDelete(holding)}
                        className="flex justify-end"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <HoldingModal isOpen={modalHolding !== undefined} holding={modalHolding} onClose={() => setModalHolding(undefined)} />
    </div>
  );
};
