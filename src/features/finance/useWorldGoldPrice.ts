import { useCallback, useEffect, useState } from 'react';
import { cacheGoldPrice, fetchWorldGoldPrice, isFreshGoldPrice, readCachedGoldPrice, type WorldGoldPrice } from '../../lib/goldPrice';

export interface WorldGoldPriceState {
  price: WorldGoldPrice | null;
  isLoading: boolean;
  hasError: boolean;
  refresh: () => void;
}

/** The world gold price: the cached one if it is fresh, otherwise fetched; a failed fetch keeps any older cached price. */
export const useWorldGoldPrice = (): WorldGoldPriceState => {
  const [price, setPrice] = useState<WorldGoldPrice | null>(() => readCachedGoldPrice());
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const load = useCallback(() => {
    let isActive = true;
    setIsLoading(true);
    setHasError(false);
    fetchWorldGoldPrice()
      .then((next) => {
        if (!isActive) return;
        cacheGoldPrice(next);
        setPrice(next);
      })
      .catch(() => isActive && setHasError(true))
      .finally(() => isActive && setIsLoading(false));
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    const cached = readCachedGoldPrice();
    if (cached && isFreshGoldPrice(cached)) return undefined;
    return load();
  }, [load]);

  return { price, isLoading, hasError, refresh: () => void load() };
};
