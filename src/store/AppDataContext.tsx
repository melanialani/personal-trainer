import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { calcDailyTargets, type DailyTargets } from '../lib/calc';
import { createId } from '../lib/id';
import {
  LOCAL_KEY,
  MODE_KEY,
  deleteLegacyCopy as deleteLegacyStorage,
  loadStoredData,
  migrateToIndexedDb,
  saveStoredData,
  type StorageMode,
} from '../lib/persistence';
import type { AppData } from '../types';

type CollectionKey = 'weights' | 'foodLog' | 'workoutLog' | 'customFoods' | 'periods';
type CollectionItem<K extends CollectionKey> = AppData[K][number];

export interface StorageState {
  mode: StorageMode;
  /** The pre-move localStorage copy still exists (IndexedDB mode). */
  hasLegacyCopy: boolean;
  /** Storage could not be read; saving is switched off so the real data is never overwritten. */
  loadError: string | null;
}

interface AppDataContextValue {
  data: AppData;
  targets: DailyTargets | null;
  hasStorageError: boolean;
  storage: StorageState;
  update: (updater: (current: AppData) => AppData) => void;
  upsert: <K extends CollectionKey>(key: K, items: CollectionItem<K> | CollectionItem<K>[]) => void;
  remove: (key: CollectionKey, id: string) => void;
  /** Saves `next` first and shows it only once it is stored (restore, undo). Throws when saving fails. */
  replaceAll: (next: AppData) => Promise<void>;
  /** Moves the data from localStorage to IndexedDB (verified copy). Throws on failure; nothing changes then. */
  migrateStorage: () => Promise<void>;
  deleteLegacyCopy: () => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

const CHANNEL = 'fitplan';
const TAB_ID = createId();

/** Gives data without an owner id one, so later restores can tell whose backup a file is. */
const withOwner = (data: AppData): AppData => (data.ownerId ? data : { ...data, ownerId: createId() });

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<AppData | null>(null);
  const [storage, setStorage] = useState<StorageState>({ mode: 'local', hasLegacyCopy: false, loadError: null });
  const [hasStorageError, setHasStorageError] = useState(false);
  /** The data object last read from or written to storage; equal objects are not saved again. */
  const persistedRef = useRef<AppData | null>(null);
  const storageRef = useRef(storage);
  storageRef.current = storage;
  const channelRef = useRef<BroadcastChannel | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const applyLoaded = useCallback((result: Awaited<ReturnType<typeof loadStoredData>>) => {
    persistedRef.current = result.error ? null : result.data;
    setStorage({ mode: result.mode, hasLegacyCopy: result.hasLegacyCopy, loadError: result.error });
    setData(result.error ? result.data : withOwner(result.data));
  }, []);

  const reload = useCallback(async () => applyLoaded(await loadStoredData()), [applyLoaded]);

  // First load. A discarded mount (React StrictMode mounts twice in dev) must not apply its result: it could land
  // after the page already changed the data (e.g. `#/bible?ref=` opening a passage) and overwrite that change.
  useEffect(() => {
    let isActive = true;
    void loadStoredData().then((result) => isActive && applyLoaded(result));
    return () => {
      isActive = false;
    };
  }, [applyLoaded]);

  const persist = useCallback((next: AppData): Promise<void> => {
    const { mode, loadError } = storageRef.current;
    if (loadError) return Promise.reject(new Error(loadError));
    // Saves run one after another so an older save can never land after a newer one.
    const run = saveQueue.current.then(async () => {
      await saveStoredData(mode, next);
      persistedRef.current = next;
      channelRef.current?.postMessage({ type: 'saved', from: TAB_ID });
    });
    saveQueue.current = run.catch(() => undefined);
    return run;
  }, []);

  useEffect(() => {
    if (!data || data === persistedRef.current || storage.loadError) return;
    persist(data).then(
      () => setHasStorageError(false),
      () => setHasStorageError(true),
    );
  }, [data, storage.loadError, persist]);

  // Keep open tabs in sync: IndexedDB tabs tell each other after saving; localStorage fires `storage` events.
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL);
      channel.onmessage = (event: MessageEvent<{ type: string; from: string }>) => {
        if (event.data.from === TAB_ID) return;
        if (event.data.type === 'saved') void reload();
        if (event.data.type === 'moved') window.location.reload();
      };
      channelRef.current = channel;
    }
    const handleStorage = (event: StorageEvent) => {
      if (event.key === MODE_KEY) window.location.reload();
      else if (event.key === LOCAL_KEY && storageRef.current.mode === 'local') void reload();
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      channelRef.current?.close();
      channelRef.current = null;
      window.removeEventListener('storage', handleStorage);
    };
  }, [reload]);

  const update = useCallback((updater: (current: AppData) => AppData) => setData((current) => (current ? updater(current) : current)), []);

  const upsert = useCallback(<K extends CollectionKey>(key: K, items: CollectionItem<K> | CollectionItem<K>[]) => {
    const list = (Array.isArray(items) ? items : [items]) as { id: string }[];
    update((current) => {
      const existing = current[key] as { id: string }[];
      const incomingIds = new Set(list.map((item) => item.id));
      const updated = existing.map((item) => list.find((next) => next.id === item.id) ?? item);
      const added = list.filter((item) => !existing.some((e) => e.id === item.id));
      return { ...current, [key]: incomingIds.size ? [...updated, ...added] : existing };
    });
  }, [update]);

  const remove = useCallback((key: CollectionKey, id: string) => {
    update((current) => ({ ...current, [key]: (current[key] as { id: string }[]).filter((item) => item.id !== id) }));
  }, [update]);

  const replaceAll = useCallback(
    async (next: AppData) => {
      const stored = withOwner(next);
      await persist(stored);
      setHasStorageError(false);
      setData(stored);
    },
    [persist],
  );

  const migrateStorage = useCallback(async () => {
    if (!data || storageRef.current.mode !== 'local') return;
    if (storageRef.current.loadError) throw new Error(storageRef.current.loadError);
    await saveQueue.current;
    await migrateToIndexedDb(data);
    persistedRef.current = data;
    setStorage({ mode: 'indexeddb', hasLegacyCopy: true, loadError: null });
    channelRef.current?.postMessage({ type: 'moved', from: TAB_ID });
  }, [data]);

  const deleteLegacyCopy = useCallback(() => {
    deleteLegacyStorage();
    setStorage((current) => ({ ...current, hasLegacyCopy: false }));
  }, []);

  const targets = useMemo(
    () => (data?.profile ? calcDailyTargets(data.profile, data.weights) : null),
    [data?.profile, data?.weights],
  );

  const value = useMemo(
    () =>
      data
        ? { data, targets, hasStorageError: hasStorageError || storage.loadError !== null, storage, update, upsert, remove, replaceAll, migrateStorage, deleteLegacyCopy }
        : null,
    [data, targets, hasStorageError, storage, update, upsert, remove, replaceAll, migrateStorage, deleteLegacyCopy],
  );

  // Storage is read asynchronously (IndexedDB); render nothing for that split second instead of empty data.
  if (!value) return <div className="min-h-dvh" aria-busy="true" />;
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export const useAppData = (): AppDataContextValue => {
  const context = useContext(AppDataContext);
  if (!context) throw new Error('useAppData must be used inside AppDataProvider');
  return context;
};
