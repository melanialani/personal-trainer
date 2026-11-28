import { formatBytes, formatNumber } from '../../lib/format';
import type { StorageMode, StorageUsage } from '../../lib/persistence';
import { ProgressBar } from '../../shared/components/ProgressBar';
import { COLORS } from '../../shared/theme';
import { LOCAL_WARN_SHARE } from './useStorageUsage';

interface StorageUsageInfoProps {
  usage: StorageUsage | null;
  mode: StorageMode;
}

/** "Data size 1.2 MB · 24% of about 5 MB" with a bar (the bar turns amber when it is getting full). */
export const StorageUsageInfo = ({ usage, mode }: StorageUsageInfoProps) => {
  if (!usage) return <p className="text-sm text-slate-500">Measuring…</p>;
  const share = usage.usedShare;
  const limit = mode === 'local' ? 'about 5 MB (old storage)' : usage.quotaBytes ? `${formatBytes(usage.quotaBytes)} available to this site` : null;
  return (
    <div className="space-y-1.5" data-testid="storage-usage">
      <p className="text-sm text-slate-700">
        Data size <span className="font-semibold text-slate-900">{formatBytes(usage.dataBytes)}</span>
        {share !== null && limit && (
          <span className="text-slate-500">
            {' '}
            · {share > 0 && share < 0.01 ? 'under 1%' : `${formatNumber(share * 100)}%`} of {limit}
          </span>
        )}
      </p>
      {share !== null && <ProgressBar value={share} color={share >= LOCAL_WARN_SHARE ? COLORS.warning : undefined} />}
    </div>
  );
};
