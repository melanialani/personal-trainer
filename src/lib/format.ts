export const formatNumber = (value: number, maxFractionDigits = 0): string =>
  value.toLocaleString('en-US', { maximumFractionDigits: maxFractionDigits });

export const formatKcal = (value: number): string => `${formatNumber(Math.round(value))} kcal`;

export const formatGrams = (value: number): string => `${formatNumber(value, value < 10 ? 1 : 0)} g`;

export const formatKg = (value: number): string => `${formatNumber(value, 1)} kg`;

/** Number with an explicit "+" for positive values, e.g. "+0.4". */
export const formatSigned = (value: number, maxFractionDigits = 1): string =>
  `${value > 0 ? '+' : ''}${formatNumber(value, maxFractionDigits)}`;

/** "1.5 × 1 bowl" */
export const formatServings = (servings: number, servingLabel: string): string =>
  `${formatNumber(servings, 2)} × ${servingLabel}`;

/** "1 item", "3 items" */
export const pluralize = (count: number, singular: string, plural = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : plural}`;

/** Lower-case and strip accents (diacritics) for search matching, e.g. "Café" → "cafe". */
export const foldAccents = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** "850 KB", "1.2 MB", "3.4 GB" (1 KB = 1024 bytes). */
export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${formatNumber(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${formatNumber(value, value < 10 ? 1 : 0)} ${units[unit]}`;
};

// Money and finance figures use Indonesian grouping (1.250.000, 4,5%), as rupiah amounts are read that way.
const ID_LOCALE = 'id-ID';

/** Indonesian number format: "1.250.000", "2,5". */
export const formatIdNumber = (value: number, maxFractionDigits = 0): string =>
  value.toLocaleString(ID_LOCALE, { maximumFractionDigits: maxFractionDigits });

/** "Rp 1.250.000" (rounded to whole rupiah; negative as "−Rp 50.000"). */
export const formatRupiah = (value: number): string =>
  `${value < 0 ? '−' : ''}Rp ${formatIdNumber(Math.round(Math.abs(value)))}`;

/** Short rupiah for chart axes and tight spots: "Rp 1,2 jt", "Rp 3,4 M". */
export const formatRupiahCompact = (value: number): string =>
  `Rp ${value.toLocaleString(ID_LOCALE, { notation: 'compact', maximumFractionDigits: 1 })}`;

/** "4,5%" */
export const formatPercentId = (value: number, maxFractionDigits = 1): string => `${formatIdNumber(value, maxFractionDigits)}%`;

/** "2,5 g" */
export const formatGold = (grams: number): string => `${formatIdNumber(grams, 3)} g`;

/** Rupiah typed by hand ("10.000.000", "Rp 10000") → whole rupiah; '' when there are no digits. */
export const parseMoney = (text: string): number | '' => {
  const digits = text.replace(/\D/g, '');
  return digits === '' ? '' : Number(digits.slice(0, 15));
};
