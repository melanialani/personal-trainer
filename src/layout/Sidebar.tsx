import { LayoutGrid } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ThemeToggleButton } from '../shared/components/ThemeToggle';
import { Logo } from './Logo';
import { HOME_PATH, NAV_GROUPS, SETTINGS_ITEM, type NavGroup, type NavItem } from './navItems';

const SidebarLink = ({ path, label, icon: Icon }: NavItem) => (
  <NavLink
    to={path}
    end
    className={({ isActive }) =>
      `group relative flex items-center gap-3 rounded-lg px-3 py-[5px] text-sm font-medium transition-colors ${
        isActive ? 'bg-brand-50 text-brand-700 dark:text-brand-300' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`
    }
  >
    {({ isActive }) => (
      <>
        {isActive && <span className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-brand-500" aria-hidden="true" />}
        <Icon size={18} className={isActive ? '' : 'text-brand-600 dark:text-brand-400'} />
        {label}
      </>
    )}
  </NavLink>
);

const SettingsIcon = SETTINGS_ITEM.icon;

const GroupHeading = ({ group }: { group: NavGroup }) => {
  const GroupIcon = group.icon;
  return (
    <p className="flex items-center gap-2 px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
      <span className="bg-accent-gradient flex h-5 w-5 items-center justify-center rounded-md text-white" aria-hidden="true">
        <GroupIcon size={12} />
      </span>
      {group.label}
    </p>
  );
};

interface SidebarProps {
  /** The current module; null on the module picker and Settings. */
  group: NavGroup | null;
  pathFor: (group: NavGroup) => string;
}

/**
 * Desktop sidebar (Settings is the gear next to the theme button). Inside a module: "All modules" and that module's
 * pages only. Elsewhere: the list of modules.
 */
export const Sidebar = ({ group, pathFor }: SidebarProps) => (
  <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-surface bg-gradient-to-b from-pink-50/80 via-transparent to-violet-50/80 px-3 py-5 md:flex dark:from-pink-500/5 dark:to-violet-500/5">
    <div className="flex items-center justify-between gap-2 px-2">
      <Logo />
      <div className="flex items-center">
        <NavLink
          to={SETTINGS_ITEM.path}
          aria-label={SETTINGS_ITEM.label}
          title={SETTINGS_ITEM.label}
          className={({ isActive }) =>
            `inline-flex h-8 w-8 items-center justify-center rounded-lg ${
              isActive ? 'bg-brand-50 text-brand-700 dark:text-brand-300' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`
          }
        >
          <SettingsIcon size={18} />
        </NavLink>
        <ThemeToggleButton />
      </div>
    </div>
    <nav aria-label={group ? group.label : 'Modules'} className="mt-5 flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
      <NavLink
        to={HOME_PATH}
        end
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-lg px-3 py-[5px] text-sm font-semibold ${
            isActive ? 'bg-brand-50 text-brand-700 dark:text-brand-300' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`
        }
      >
        <LayoutGrid size={18} />
        All modules
      </NavLink>
      {group ? (
        <div data-accent={group.id} className="flex flex-col gap-0.5">
          <GroupHeading group={group} />
          {group.items.map((item) => (
            <SidebarLink key={item.path} {...item} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          {NAV_GROUPS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={pathFor(item)}
                data-accent={item.id}
                className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <span className="bg-accent-gradient flex h-6 w-6 items-center justify-center rounded-md text-white" aria-hidden="true">
                  <Icon size={14} />
                </span>
                {item.label}
              </NavLink>
            );
          })}
        </div>
      )}
    </nav>
  </aside>
);
