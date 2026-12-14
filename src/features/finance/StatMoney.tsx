import { formatRupiah } from '../../lib/format';

/** A rupiah amount sized to fit a StatTile (long amounts like "Rp 365.726.707" overflow the default size). */
export const StatMoney = ({ value, sign = false }: { value: number; sign?: boolean }) => (
  <span className="block whitespace-nowrap text-lg leading-tight sm:text-xl">
    {sign && value > 0 ? '+' : ''}
    {formatRupiah(value)}
  </span>
);
