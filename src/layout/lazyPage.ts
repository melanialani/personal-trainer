import { lazy, type ComponentType } from 'react';

/**
 * A page loaded on first visit. Pages use named exports, so the loader's module is mapped to `{ default }`.
 * After a deploy, an open tab may ask for a chunk that no longer exists; one reload fetches the new version.
 */
export const lazyPage = <M extends Record<string, unknown>>(loader: () => Promise<M>, name: keyof M & string) =>
  lazy(async () => {
    try {
      const module = await loader();
      sessionStorage.removeItem(RELOAD_KEY);
      return { default: module[name] as ComponentType };
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1');
        window.location.reload();
        return new Promise<never>(() => undefined);
      }
      throw error;
    }
  });

const RELOAD_KEY = 'fitplan:chunkReload';
