import { INSTRUMENTS } from '../../../data/investing';
import { formatPercentId } from '../../../lib/format';
import { INSTRUMENT_COLORS } from '../../../shared/theme';
import type { Allocation } from '../../../types';

/** The split as one stacked bar; the full version adds a legend under it. */
export const AllocationBar = ({ allocation, compact = false }: { allocation: Allocation; compact?: boolean }) => {
  const parts = INSTRUMENTS.filter((instrument) => allocation[instrument.id] > 0);
  const label = parts.map((instrument) => `${instrument.name} ${formatPercentId(allocation[instrument.id])}`).join(', ');
  return (
    <div className={compact ? 'mt-1 w-40' : ''}>
      <div className={`flex overflow-hidden rounded-full bg-slate-100 ${compact ? 'h-1.5' : 'h-3'}`} role="img" aria-label={label}>
        {parts.map((instrument) => (
          <span key={instrument.id} style={{ width: `${allocation[instrument.id]}%`, background: INSTRUMENT_COLORS[instrument.id] }} />
        ))}
      </div>
      {!compact && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
          {parts.map((instrument) => (
            <li key={instrument.id} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: INSTRUMENT_COLORS[instrument.id] }} aria-hidden="true" />
              {instrument.short} {formatPercentId(allocation[instrument.id])}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
