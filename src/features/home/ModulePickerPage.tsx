import { ArrowRight, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { findItemByPath, NAV_GROUPS, SETTINGS_ITEM } from '../../layout/navItems';
import { useNavGroup } from '../../layout/useNavGroup';
import { Card } from '../../shared/components/Card';
import { useAppData } from '../../store/AppDataContext';

/** Home: pick a module. Each module then shows only its own pages in the menu. */
export const ModulePickerPage = () => {
  const { data } = useAppData();
  const { lastGroup, pathFor } = useNavGroup();
  const name = data.profile?.name.trim().split(/\s+/)[0];
  const lastPage = lastGroup ? findItemByPath(pathFor(lastGroup)) : undefined;

  return (
    <>
      <header className="mb-5">
        <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">{name ? `Hi, ${name}` : 'Welcome to LifePlan'}</h1>
        <p className="mt-1 text-sm text-slate-500">Choose what you want to work on. Each module has its own menu.</p>
      </header>

      {lastGroup && lastPage && (
        <Link
          to={pathFor(lastGroup)}
          data-accent={lastGroup.id}
          className="bg-accent-strong mb-5 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-white shadow-md shadow-brand-700/30"
        >
          <span className="min-w-0">
            <span className="block text-xs font-medium text-white/90">Continue where you left off</span>
            <span className="block truncate font-display text-base font-bold">
              {lastGroup.label} · {lastPage.label}
            </span>
          </span>
          <ArrowRight size={20} className="shrink-0" />
        </Link>
      )}

      <nav aria-label="Modules" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {NAV_GROUPS.map((group) => {
          const Icon = group.icon;
          return (
            <Link
              key={group.id}
              to={pathFor(group)}
              data-accent={group.id}
              className="group rounded-2xl border border-slate-200 bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
            >
              <span className="flex items-center gap-3">
                <span className="bg-accent-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-base font-bold text-slate-900">{group.label}</span>
                  <span className="block text-xs text-slate-500">{group.description}</span>
                </span>
              </span>
              <span className="mt-3 flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span key={item.path} className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700 dark:text-brand-300">
                    {item.label}
                  </span>
                ))}
              </span>
            </Link>
          );
        })}
      </nav>

      <Card className="mt-5" tone="sky">
        <Link to={SETTINGS_ITEM.path} className="flex items-center gap-3 text-sm font-medium text-slate-700">
          <Settings size={18} className="text-slate-500" />
          Data & Settings: backup, restore, storage, theme
        </Link>
      </Card>
    </>
  );
};
