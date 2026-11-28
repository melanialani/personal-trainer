import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildFullData } from '../test/fullData';
import {
  LOCAL_KEY,
  MODE_KEY,
  deleteLegacyCopy,
  estimateUsage,
  loadStoredData,
  migrateToIndexedDb,
  resetDbConnection,
  saveStoredData,
} from './persistence';
import { createEmptyData } from './storage';

type QuotaStorage = Storage & { quota: number };
const storage = () => localStorage as QuotaStorage;

beforeEach(() => {
  localStorage.clear();
  storage().quota = Infinity;
  // A brand-new, empty IndexedDB for every test.
  globalThis.indexedDB = new IDBFactory();
  resetDbConnection();
});

describe('loading', () => {
  it('a new install starts on IndexedDB with empty data', async () => {
    const result = await loadStoredData();
    expect(result).toMatchObject({ mode: 'indexeddb', hasLegacyCopy: false, error: null });
    expect(result.data).toEqual(createEmptyData());
    expect(localStorage.getItem(MODE_KEY)).toBe('indexeddb');
  });

  it('existing localStorage data stays in localStorage until the user moves it', async () => {
    const data = buildFullData();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    const result = await loadStoredData();
    expect(result.mode).toBe('local');
    expect(result.data).toEqual(JSON.parse(JSON.stringify(data)));
  });

  it('falls back to localStorage when IndexedDB is not available (new install)', async () => {
    // @ts-expect-error simulate a browser without IndexedDB
    globalThis.indexedDB = undefined;
    resetDbConnection();
    const result = await loadStoredData();
    expect(result).toMatchObject({ mode: 'local', error: null });
  });

  it('reports damaged localStorage data instead of silently starting empty', async () => {
    localStorage.setItem(LOCAL_KEY, '{broken');
    const result = await loadStoredData();
    expect(result.error).toMatch(/damaged/);
  });

  it('IndexedDB mode that cannot open reports an error and shows the spare copy (saving is blocked by the store)', async () => {
    const data = buildFullData();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    localStorage.setItem(MODE_KEY, 'indexeddb');
    // @ts-expect-error simulate IndexedDB disappearing
    globalThis.indexedDB = undefined;
    resetDbConnection();
    const result = await loadStoredData();
    expect(result.error).toMatch(/Could not open/);
    expect(result.data.weights.length).toBe(data.weights.length);
  });

  it('IndexedDB mode with a missing record falls back to the spare localStorage copy', async () => {
    const data = buildFullData();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    localStorage.setItem(MODE_KEY, 'indexeddb');
    const result = await loadStoredData();
    expect(result).toMatchObject({ mode: 'indexeddb', hasLegacyCopy: true, error: null });
    expect(result.data).toEqual(JSON.parse(JSON.stringify(data)));
  });
});

describe('saving', () => {
  it('round-trips through IndexedDB exactly', async () => {
    const data = buildFullData();
    await loadStoredData();
    await saveStoredData('indexeddb', data);
    const result = await loadStoredData();
    expect(result.data).toEqual(JSON.parse(JSON.stringify(data)));
  });

  it('throws when localStorage is full (so the app can warn) and keeps the previous data', async () => {
    const small = createEmptyData();
    await saveStoredData('local', small);
    storage().quota = 1000;
    await expect(saveStoredData('local', buildFullData())).rejects.toThrow(/Quota/);
    expect(JSON.parse(localStorage.getItem(LOCAL_KEY)!)).toEqual(small);
  });
});

describe('moving to IndexedDB', () => {
  it('copies, verifies, switches mode and keeps the old copy', async () => {
    const data = buildFullData();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    await loadStoredData();
    await migrateToIndexedDb(data);
    expect(localStorage.getItem(MODE_KEY)).toBe('indexeddb');
    expect(localStorage.getItem(LOCAL_KEY)).not.toBeNull();
    const result = await loadStoredData();
    expect(result).toMatchObject({ mode: 'indexeddb', hasLegacyCopy: true });
    expect(result.data).toEqual(JSON.parse(JSON.stringify(data)));
  });

  it('changes nothing when IndexedDB is not available', async () => {
    const data = buildFullData();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    // @ts-expect-error simulate a browser without IndexedDB
    globalThis.indexedDB = undefined;
    resetDbConnection();
    await expect(migrateToIndexedDb(data)).rejects.toThrow(/Could not copy/);
    expect(localStorage.getItem(MODE_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem(LOCAL_KEY)!)).toEqual(JSON.parse(JSON.stringify(data)));
  });

  it('changes nothing when the read-back copy does not match', async () => {
    const data = buildFullData();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    await loadStoredData();
    // A write that stores something else (e.g. a browser bug): the read-back check must catch it.
    const original = IDBObjectStore.prototype.put;
    const spy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, _value: unknown, key?: IDBValidKey) {
      return original.call(this, '{"tampered":true}', key);
    });
    await expect(migrateToIndexedDb(data)).rejects.toThrow(/did not match/);
    spy.mockRestore();
    expect(localStorage.getItem(MODE_KEY)).toBeNull();
  });

  it('deleting the old copy only works after the move', async () => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(buildFullData()));
    expect(() => deleteLegacyCopy()).toThrow(/old storage/);
    await migrateToIndexedDb(buildFullData());
    deleteLegacyCopy();
    expect(localStorage.getItem(LOCAL_KEY)).toBeNull();
    expect((await loadStoredData()).data.weights.length).toBeGreaterThan(0);
  });
});

describe('usage', () => {
  it('reports the data size and the share of the ~5 MB localStorage limit', async () => {
    const data = buildFullData();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    const usage = await estimateUsage('local', data);
    expect(usage.dataBytes).toBe(new Blob([JSON.stringify(data)]).size);
    expect(usage.usedShare).toBeGreaterThan(0);
    expect(usage.usedShare).toBeLessThan(1);
  });
});
