import type { AppData } from '../types';
import { createEmptyData, normalizeData } from './storage';

/**
 * Where AppData lives on this device.
 * - `local`: localStorage key `fitplan:data` (original storage, about 5 MB per site).
 * - `indexeddb`: IndexedDB database `fitplan`, store `kv`, key `data` (much larger). The JSON text is stored, so it
 *   round-trips exactly like a backup file.
 * New installs start on IndexedDB; existing data moves only when the user presses "Move" in Data & Settings.
 * After a move the old localStorage copy is kept untouched as a fallback until the user deletes it.
 */
export type StorageMode = 'local' | 'indexeddb';

export const LOCAL_KEY = 'fitplan:data';
/** Per-device flag: which storage holds the data ('indexeddb' or absent = local). */
export const MODE_KEY = 'fitplan:storage';
const DB_NAME = 'fitplan';
const STORE = 'kv';
const RECORD_KEY = 'data';

/** Rough localStorage limit per site in mainstream browsers (characters of the stored text). */
export const LOCAL_LIMIT_CHARS = 5_000_000;

export interface LoadResult {
  data: AppData;
  mode: StorageMode;
  /** The pre-move localStorage copy still exists (IndexedDB mode only). */
  hasLegacyCopy: boolean;
  /** Set when storage could not be read: the app must not save, or it could overwrite the real data. */
  error: string | null;
}

const readLocal = (): string | null => {
  try {
    return localStorage.getItem(LOCAL_KEY);
  } catch {
    return null;
  }
};

const readMode = (): StorageMode => {
  try {
    return localStorage.getItem(MODE_KEY) === 'indexeddb' ? 'indexeddb' : 'local';
  } catch {
    return 'local';
  }
};

const request = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });

let dbPromise: Promise<IDBDatabase> | null = null;

const openDb = (): Promise<IDBDatabase> => {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => {
      const db = req.result;
      // Another tab upgrading the database: close so it is not blocked; the next call reopens.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error ?? new Error('Could not open IndexedDB.'));
    req.onblocked = () => reject(new Error('IndexedDB is blocked by another tab.'));
  }).catch((error: unknown) => {
    dbPromise = null;
    throw error;
  });
  return dbPromise;
};

const idbGet = async (): Promise<string | null> => {
  const db = await openDb();
  const value = await request(db.transaction(STORE, 'readonly').objectStore(STORE).get(RECORD_KEY));
  return typeof value === 'string' ? value : null;
};

const idbPut = async (text: string): Promise<void> => {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put(text, RECORD_KEY);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not save to IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Saving to IndexedDB was aborted (storage may be full).'));
  });
};

export const isIndexedDbAvailable = async (): Promise<boolean> => {
  try {
    await openDb();
    return true;
  } catch {
    return false;
  }
};

const parseStored = (text: string): AppData => normalizeData(JSON.parse(text));

/** Reads the data from wherever this device keeps it. Never throws. */
export const loadStoredData = async (): Promise<LoadResult> => {
  const localText = readLocal();
  const mode = readMode();

  if (mode === 'indexeddb') {
    try {
      const text = await idbGet();
      // The record can be missing if site data was partly cleared; fall back to the old copy when there is one.
      const data = text ? parseStored(text) : localText ? parseStored(localText) : createEmptyData();
      return { data, mode, hasLegacyCopy: localText !== null, error: null };
    } catch {
      return {
        data: localText ? safeParse(localText) : createEmptyData(),
        mode,
        hasLegacyCopy: localText !== null,
        error: 'Could not open this browser’s storage, so changes are not being saved. Close other LifePlan tabs and reload the page.',
      };
    }
  }

  if (localText !== null) {
    try {
      return { data: parseStored(localText), mode: 'local', hasLegacyCopy: false, error: null };
    } catch {
      return {
        data: createEmptyData(),
        mode: 'local',
        hasLegacyCopy: false,
        error: 'The saved data in this browser is damaged and could not be read. Restore a backup in Data & Settings.',
      };
    }
  }

  // Nothing in localStorage: a new install (or the mode flag was lost). Prefer IndexedDB when it works.
  try {
    const text = await idbGet();
    localStorage.setItem(MODE_KEY, 'indexeddb');
    return { data: text ? parseStored(text) : createEmptyData(), mode: 'indexeddb', hasLegacyCopy: false, error: null };
  } catch {
    return { data: createEmptyData(), mode: 'local', hasLegacyCopy: false, error: null };
  }
};

const safeParse = (text: string): AppData => {
  try {
    return parseStored(text);
  } catch {
    return createEmptyData();
  }
};

/** Saves the whole data set. Throws when the browser refuses (e.g. storage full). */
export const saveStoredData = async (mode: StorageMode, data: AppData): Promise<void> => {
  const text = JSON.stringify(data);
  if (mode === 'indexeddb') {
    await idbPut(text);
    return;
  }
  localStorage.setItem(LOCAL_KEY, text);
};

/**
 * Copies the localStorage data into IndexedDB, reads it back and compares it byte for byte, and only then switches
 * this device to IndexedDB. On any failure nothing changes and the app keeps using localStorage.
 */
export const migrateToIndexedDb = async (data: AppData): Promise<void> => {
  const text = JSON.stringify(data);
  try {
    await idbPut(text);
  } catch (error) {
    throw new Error(`Could not copy the data to the larger storage: ${(error as Error).message}`);
  }
  const copied = await idbGet().catch(() => null);
  if (copied !== text) throw new Error('The copy did not match the original, so nothing was changed. Try again later.');
  localStorage.setItem(MODE_KEY, 'indexeddb');
};

/** Removes the pre-move localStorage copy (IndexedDB mode only). */
export const deleteLegacyCopy = (): void => {
  if (readMode() !== 'indexeddb') throw new Error('The data still lives in the old storage.');
  localStorage.removeItem(LOCAL_KEY);
};

export interface StorageUsage {
  /** Bytes the data takes (UTF-8 JSON). */
  dataBytes: number;
  /** Share of the storage limit in use, 0–1, when the browser tells us. */
  usedShare: number | null;
  /** Browser quota for this site in bytes (IndexedDB mode), when known. */
  quotaBytes: number | null;
}

export const estimateUsage = async (mode: StorageMode, data: AppData): Promise<StorageUsage> => {
  const text = JSON.stringify(data);
  const dataBytes = new Blob([text]).size;
  if (mode === 'local') {
    const legacyChars = Object.keys(localStorage).reduce((total, key) => total + key.length + (localStorage.getItem(key)?.length ?? 0), 0);
    return { dataBytes, usedShare: Math.min(1, legacyChars / LOCAL_LIMIT_CHARS), quotaBytes: null };
  }
  try {
    const estimate = await navigator.storage?.estimate?.();
    if (estimate?.quota) return { dataBytes, usedShare: (estimate.usage ?? 0) / estimate.quota, quotaBytes: estimate.quota };
  } catch {
    // Unknown quota: show the data size only.
  }
  return { dataBytes, usedShare: null, quotaBytes: null };
};

/** Asks the browser to keep this site's data when space runs low. Resolves to whether it is protected. */
export const requestPersistentStorage = async (): Promise<boolean> => {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
};

export const isPersistentStorage = async (): Promise<boolean> => {
  try {
    return (await navigator.storage?.persisted?.()) ?? false;
  } catch {
    return false;
  }
};

/** For tests: forget the cached connection. */
export const resetDbConnection = (): void => {
  dbPromise = null;
};
