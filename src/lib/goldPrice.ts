/*
 * World (spot) gold price in rupiah per gram, fetched in the browser (no backend, no API key):
 * - gold-api.com: XAU spot price in USD per troy ounce.
 * - Frankfurter (api.frankfurter.dev): European Central Bank reference rate USD → IDR.
 * This is the international price, not an Antam / Pegadaian retail or buyback price (those have no public API).
 * The last result is cached on this device (`fitplan:goldSpot`, not in backups) so reopening the page does not refetch.
 */

const GOLD_URL = 'https://api.gold-api.com/price/XAU';
const FX_URL = 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR';
export const GOLD_SPOT_KEY = 'fitplan:goldSpot';
/** Grams in one troy ounce. */
export const GRAMS_PER_TROY_OUNCE = 31.1034768;
/** A cached price younger than this is reused. */
const CACHE_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 10_000;

export interface WorldGoldPrice {
  /** Rupiah per gram, rounded to whole rupiah. */
  pricePerGram: number;
  usdPerOunce: number;
  usdToIdr: number;
  /** When gold-api.com last updated the price (ISO). */
  priceUpdatedAt: string;
  /** Date of the exchange rate (YYYY-MM-DD). */
  rateDate: string;
  /** When this device fetched it (ISO). */
  fetchedAt: string;
}

export const spotPricePerGram = (usdPerOunce: number, usdToIdr: number): number => Math.round((usdPerOunce * usdToIdr) / GRAMS_PER_TROY_OUNCE);

const isPositive = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

const getJson = async (url: string, signal: AbortSignal): Promise<unknown> => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${new URL(url).host} returned ${response.status}`);
  return response.json();
};

/** Fetches both sources at once. Throws when either fails or answers with something unexpected. */
export const fetchWorldGoldPrice = async (now = new Date()): Promise<WorldGoldPrice> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const [gold, fx] = (await Promise.all([getJson(GOLD_URL, controller.signal), getJson(FX_URL, controller.signal)])) as [
      { price?: unknown; updatedAt?: unknown },
      { rates?: { IDR?: unknown }; date?: unknown },
    ];
    const usdPerOunce = gold?.price;
    const usdToIdr = fx?.rates?.IDR;
    if (!isPositive(usdPerOunce) || !isPositive(usdToIdr)) throw new Error('Unexpected price data');
    return {
      pricePerGram: spotPricePerGram(usdPerOunce, usdToIdr),
      usdPerOunce,
      usdToIdr,
      priceUpdatedAt: typeof gold.updatedAt === 'string' ? gold.updatedAt : now.toISOString(),
      rateDate: typeof fx.date === 'string' ? fx.date : '',
      fetchedAt: now.toISOString(),
    };
  } finally {
    clearTimeout(timer);
  }
};

export const readCachedGoldPrice = (): WorldGoldPrice | null => {
  try {
    const value = JSON.parse(localStorage.getItem(GOLD_SPOT_KEY) ?? 'null') as WorldGoldPrice | null;
    return value && isPositive(value.pricePerGram) && typeof value.fetchedAt === 'string' ? value : null;
  } catch {
    return null;
  }
};

export const isFreshGoldPrice = (price: WorldGoldPrice, now = new Date()): boolean => now.getTime() - new Date(price.fetchedAt).getTime() < CACHE_MS;

export const cacheGoldPrice = (price: WorldGoldPrice): void => {
  try {
    localStorage.setItem(GOLD_SPOT_KEY, JSON.stringify(price));
  } catch {
    // Storage full or blocked: the price is still shown, just not cached.
  }
};
