import { LayoutGrid } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { ThemeToggleButton } from '../shared/components/ThemeToggle';
import { LogoMark } from './Logo';
import { HOME_PATH, SETTINGS_ITEM, type NavGroup } from './navItems';

const SettingsIcon = SETTINGS_ITEM.icon;

/**
 * Phone top bar. Not a menu: the module's pages are in the bottom bar. Left: back to the module picker plus the
 * current module's name (or the logo on the picker itself). Right: Settings and theme.
 */
export const MobileHeader = ({ group, isHome }: { group: NavGroup | null; isHome: boolean }) => {
  const Icon = group?.icon;
  return (
    // Fixed (not sticky) and solid (no backdrop-filter): Firefox for Android painted the sticky, blurred version as an
    // empty strip when its toolbar slid away. AppLayout pads <main> by the header height on phones.
    <header className="no-print fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200 bg-surface px-3 md:hidden">
      <span className="bg-rainbow absolute inset-x-0 bottom-0 h-0.5" aria-hidden="true" />
      {isHome ? (
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          <LogoMark />
          <span className="font-display text-base font-extrabold text-slate-900">LifePlan</span>
        </span>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Link
            to={HOME_PATH}
            aria-label="All modules"
            title="All modules"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            <LayoutGrid size={16} />
            Modules
          </Link>
          {group && Icon && (
            <span className="flex min-w-0 items-center gap-2">
              <span className="bg-accent-strong flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white" aria-hidden="true">
                <Icon size={16} />
              </span>
              <span className="truncate font-display text-sm font-bold text-slate-900">{group.label}</span>
            </span>
          )}
        </div>
      )}
      <NavLink
        to={SETTINGS_ITEM.path}
        aria-label={SETTINGS_ITEM.label}
        title={SETTINGS_ITEM.label}
        className={({ isActive }) =>
          `inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            isActive ? 'bg-brand-50 text-brand-700 dark:text-brand-300' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`
        }
      >
        <SettingsIcon size={18} />
      </NavLink>
      <ThemeToggleButton />
    </header>
  );
};
