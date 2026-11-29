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
