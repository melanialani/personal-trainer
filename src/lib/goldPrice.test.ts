import { afterEach, describe, expect, it, vi } from 'vitest';
import { cacheGoldPrice, fetchWorldGoldPrice, GOLD_SPOT_KEY, isFreshGoldPrice, readCachedGoldPrice, spotPricePerGram } from './goldPrice';

const respond = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

const mockFetch = (gold: () => Promise<Response>, fx: () => Promise<Response>) =>
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => (url.includes('gold-api') ? gold() : fx())),
  );

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('world gold price', () => {
  it('converts USD per troy ounce to rupiah per gram', () => {
    expect(spotPricePerGram(3707.19, 18_391)).toBe(Math.round((3707.19 * 18_391) / 31.1034768));
    expect(spotPricePerGram(31.1034768, 1)).toBe(1);
  });

  it('combines both sources', async () => {
    mockFetch(
      () => respond({ price: 3000, updatedAt: '2026-12-14T07:48:00Z' }),
      () => respond({ date: '2026-12-11', rates: { IDR: 18_000 } }),
    );
    const price = await fetchWorldGoldPrice(new Date('2026-12-14T08:00:00Z'));
    expect(price).toEqual({
      pricePerGram: spotPricePerGram(3000, 18_000),
      usdPerOunce: 3000,
      usdToIdr: 18_000,
      priceUpdatedAt: '2026-12-14T07:48:00Z',
      rateDate: '2026-12-11',
      fetchedAt: '2026-12-14T08:00:00.000Z',
    });
  });

  it('fails on an HTTP error, a network error or unexpected data', async () => {
    mockFetch(() => respond({ error: 'busy' }, 503), () => respond({ rates: { IDR: 18_000 } }));
    await expect(fetchWorldGoldPrice()).rejects.toThrow('503');
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')), () => respond({ rates: { IDR: 18_000 } }));
    await expect(fetchWorldGoldPrice()).rejects.toThrow('Failed to fetch');
    mockFetch(() => respond({ price: 'n/a' }), () => respond({ rates: { IDR: 18_000 } }));
    await expect(fetchWorldGoldPrice()).rejects.toThrow('Unexpected price data');
    mockFetch(() => respond({ price: 3000 }), () => respond({ rates: {} }));
    await expect(fetchWorldGoldPrice()).rejects.toThrow('Unexpected price data');
  });

  it('caches on this device; fresh for an hour; ignores broken cache', () => {
    expect(readCachedGoldPrice()).toBeNull();
    const price = { pricePerGram: 2_000_000, usdPerOunce: 3000, usdToIdr: 18_000, priceUpdatedAt: '', rateDate: '', fetchedAt: '2026-12-14T08:00:00.000Z' };
    cacheGoldPrice(price);
    expect(readCachedGoldPrice()).toEqual(price);
    expect(isFreshGoldPrice(price, new Date('2026-12-14T08:59:00Z'))).toBe(true);
    expect(isFreshGoldPrice(price, new Date('2026-12-14T09:01:00Z'))).toBe(false);
    localStorage.setItem(GOLD_SPOT_KEY, '{not json');
    expect(readCachedGoldPrice()).toBeNull();
    localStorage.setItem(GOLD_SPOT_KEY, JSON.stringify({ ...price, pricePerGram: -1 }));
    expect(readCachedGoldPrice()).toBeNull();
  });
});
