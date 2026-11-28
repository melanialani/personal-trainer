import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Scroll position per history entry (react-router location key), kept for the tab's lifetime. */
const STORAGE_KEY = 'fitplan:scroll';
/** Pages that restore their own position (the Bible reader scrolls to the saved verse). */
const SELF_SCROLLING = ['/bible'];
const RESTORE_TIMEOUT_MS = 2500;

const readPositions = (): Record<string, number> => {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}');
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
};

const positions = readPositions();
let saveTimer = 0;
const persist = () => {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
    } catch {
      // Private mode / full: positions just live in memory.
    }
  }, 200);
};

/**
 * History entries made outside the app (first load, a typed or bookmarked address) all share the key "default", so
 * their positions are kept per address instead; otherwise every such page would inherit the last one's position.
 */
const entryKey = (location: { key: string; pathname: string; search: string }) =>
  location.key === 'default' ? `default:${location.pathname}${location.search}` : location.key;

/**
 * Back / Forward return to the exact scroll position of that page; a new page opens at the top. Changing only the
 * query on the same page (opening a detail, switching a tab, typing a search) keeps the position.
 * Content that loads later (readings, charts) is waited for: the restore retries until the page is tall enough,
 * and stops as soon as the user scrolls or touches the page.
 * Rendered before <Outlet /> so pages that scroll themselves run after it.
 */
export const ScrollRestoration = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const keyRef = useRef(entryKey(location));
  const pathRef = useRef<string | null>(null);

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const onScroll = () => {
      positions[keyRef.current] = window.scrollY;
      persist();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useLayoutEffect(() => {
    const isSamePage = pathRef.current === location.pathname;
    pathRef.current = location.pathname;
    const key = entryKey(location);
    keyRef.current = key;
    if (isSamePage) {
      // Same page, new query: remember the current position under the new entry too.
      positions[key] = positions[key] ?? window.scrollY;
      return undefined;
    }
    const target = navigationType === 'POP' ? positions[key] : undefined;
    if (target === undefined || SELF_SCROLLING.includes(location.pathname)) {
      if (!SELF_SCROLLING.includes(location.pathname) || navigationType !== 'POP') window.scrollTo(0, 0);
      return undefined;
    }

    let frame = 0;
    const startedAt = performance.now();
    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('keydown', stop);
    };
    const attempt = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.min(target, Math.max(0, maxScroll)));
      if (maxScroll >= target || performance.now() - startedAt > RESTORE_TIMEOUT_MS) {
        stop();
        return;
      }
      frame = requestAnimationFrame(attempt);
    };
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('keydown', stop);
    attempt();
    return stop;
    // location.search is part of the key for outside entries only; a query change alone is handled above.
  }, [location.key, location.pathname, navigationType]);

  return null;
};
