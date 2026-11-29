import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { findGroupByPath, NAV_GROUPS, type NavGroup, type NavGroupId } from './navItems';

/** Per-device UI memory (not in backups): the last page opened in each module, and the last module. */
const LAST_PATHS_KEY = 'fitplan:nav';
const LAST_GROUP = 'lastGroup';

type LastPaths = Partial<Record<NavGroupId | typeof LAST_GROUP, string>>;

const readLastPaths = (): LastPaths => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LAST_PATHS_KEY) ?? '{}');
    return typeof parsed === 'object' && parsed !== null ? (parsed as LastPaths) : {};
  } catch {
    return {};
  }
};

/**
 * `group`: the module of the current page, or null on pages outside every module (module picker, Settings).
 * `accentGroup`: the color to use (the current module, else the last one used). `lastGroup` / `pathFor` power
 * "continue where you left off": a module reopens on the page last used in it.
 */
export const useNavGroup = () => {
  const { pathname } = useLocation();
  const [lastPaths, setLastPaths] = useState(readLastPaths);
  const group = findGroupByPath(pathname) ?? null;

  useEffect(() => {
    if (!group) return;
    setLastPaths((current) => {
      if (current[group.id] === pathname && current[LAST_GROUP] === group.id) return current;
      const next = { ...current, [group.id]: pathname, [LAST_GROUP]: group.id };
      try {
        localStorage.setItem(LAST_PATHS_KEY, JSON.stringify(next));
      } catch {
        // Storage unavailable: modules then open on their first page.
      }
      return next;
    });
  }, [group, pathname]);

  const lastGroup = NAV_GROUPS.find((item) => item.id === lastPaths[LAST_GROUP]) ?? null;
  const accentGroup = group ?? lastGroup ?? NAV_GROUPS[0];

  /** Where opening a module goes: the page last used in it (if it still exists), else its first page. */
  const pathFor = (target: NavGroup): string => {
    const last = lastPaths[target.id];
    return last && findGroupByPath(last)?.id === target.id ? last : target.items[0].path;
  };

  return { group, accentGroup, lastGroup, pathFor };
};
