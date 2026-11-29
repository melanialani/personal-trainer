import { useEffect, useState } from 'react';
import { estimateUsage, type StorageUsage } from '../../lib/persistence';
import { useAppData } from '../../store/AppDataContext';

/** Size of the data and how full this browser's storage is (re-measured when the data changes). */
export const useStorageUsage = (isEnabled = true): StorageUsage | null => {
  const { data, storage } = useAppData();
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  useEffect(() => {
    if (!isEnabled) return undefined;
    let isCurrent = true;
    // Measuring stringifies the whole data set; wait for typing/edits to settle.
    const timer = window.setTimeout(() => {
      void estimateUsage(storage.mode, data).then((next) => isCurrent && setUsage(next));
    }, 300);
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [data, storage.mode, isEnabled]);
  return usage;
};

/** From this share of the localStorage limit on, the app suggests moving to the larger storage. */
export const LOCAL_WARN_SHARE = 0.7;
