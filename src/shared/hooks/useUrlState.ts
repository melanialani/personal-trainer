import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

/**
 * The query as it is right now. react-router's functional setter hands over the query from the last render, so two
 * changes in one click (e.g. "Clear" resetting search and filters) would overwrite each other; the address bar is
 * already up to date after each change.
 */
const latestParams = (): URLSearchParams => new URLSearchParams(window.location.hash.split('?')[1] ?? '');

interface SetOptions {
  /** true = a new history entry (Back returns to the previous value); false = replace (typing, filters). */
  push?: boolean;
}

/**
 * A string kept in the URL query (`?key=value`), so Back / Forward, reloads and shared links bring it back.
 * The default value is left out of the URL. Typing and filters replace the entry; tabs push a new one.
 */
export const useUrlParam = (key: string, fallback = '', defaultOptions: SetOptions = {}) => {
  const [params, setParams] = useSearchParams();
  const value = params.get(key) ?? fallback;
  const setValue = useCallback(
    (next: string, options: SetOptions = defaultOptions) => {
      setParams(
        () => {
          const updated = latestParams();
          if (next === fallback || next === '') updated.delete(key);
          else updated.set(key, next);
          return updated;
        },
        { replace: !options.push, preventScrollReset: true },
      );
    },
    // defaultOptions is a literal at call sites; only its push flag matters.
    [key, fallback, setParams, defaultOptions.push],
  );
  return [value, setValue] as const;
};

/** A tab kept in the URL; each switch is a history entry, so Back returns to the previous tab. */
export const useUrlTab = <T extends string>(key: string, tabs: readonly { value: T }[], fallback: T) => {
  const [raw, setRaw] = useUrlParam(key, fallback, { push: true });
  const value = (tabs.find((tab) => tab.value === raw)?.value ?? fallback) as T;
  return [value, setRaw as (next: T) => void] as const;
};

/**
 * A detail view (modal) addressed by the URL, e.g. `?med=ranitidine`. Opening adds a history entry, so the phone's
 * Back button closes it and leaves the page (and its scroll position) exactly as it was. Closing with × goes back
 * the same way; a modal opened from a shared link closes by removing the query instead.
 */
export const useUrlModal = (key: string) => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const value = params.get(key);

  const open = useCallback(
    (id: string) => {
      setParams(
        () => {
          const updated = latestParams();
          updated.set(key, id);
          return updated;
        },
        { state: { openedModal: key }, preventScrollReset: true, replace: params.has(key) },
      );
    },
    [key, setParams, params],
  );

  const close = useCallback(() => {
    if ((location.state as { openedModal?: string } | null)?.openedModal === key) {
      navigate(-1);
      return;
    }
    setParams(
      () => {
        const updated = latestParams();
        updated.delete(key);
        return updated;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [key, location.state, navigate, setParams]);

  return { value, open, close };
};

/**
 * Several filters kept in the URL query (defaults are left out). Changes replace the history entry, so Back leaves the
 * page instead of undoing each filter, but returning to the page brings the filters back.
 */
export const useUrlFilters = <T extends { [K in keyof T]: string }>(defaults: T) => {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => [key, params.get(key) ?? fallback])) as T;
  const setValues = useCallback(
    (patch: Partial<T>) => {
      setParams(
        () => {
          const updated = latestParams();
          (Object.entries(patch) as [keyof T & string, string | undefined][]).forEach(([key, next]) => {
            if (next === undefined || next === '' || next === defaults[key]) updated.delete(key);
            else updated.set(key, next);
          });
          return updated;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    // `defaults` is a module-level constant at every call site.
    [setParams, defaults],
  );
  return [values, setValues] as const;
};
