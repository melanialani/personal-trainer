import { AlertCircle } from 'lucide-react';
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BackupReminder } from '../features/backup/BackupReminder';
import { Notice } from '../shared/components/Notice';
import { PageBoundary } from './PageBoundary';
import { UpdatePrompt } from './UpdatePrompt';
import { useKeyboardOpen } from '../shared/hooks/useKeyboardOpen';
import { useAppData } from '../store/AppDataContext';
import { BottomNav } from './BottomNav';
import { MobileHeader } from './MobileHeader';
import { ScrollRestoration } from './ScrollRestoration';
import { Sidebar } from './Sidebar';
import { HOME_PATH } from './navItems';
import { useNavGroup } from './useNavGroup';

export const AppLayout = () => {
  const { hasStorageError, storage } = useAppData();
  const { group, accentGroup, pathFor } = useNavGroup();
  const { pathname } = useLocation();
  const isKeyboardOpen = useKeyboardOpen();

  // The module accent lives on <html> so modals and toasts (rendered outside this tree) follow it too.
  useEffect(() => {
    document.documentElement.dataset.accent = accentGroup.id;
  }, [accentGroup.id]);

  return (
    <div className="relative min-h-dvh md:flex">
      <Sidebar group={group} pathFor={pathFor} />
      <MobileHeader group={group} isHome={pathname === HOME_PATH} />

      <main className={`relative isolate min-w-0 flex-1 px-4 ${group ? 'pb-28' : 'pb-10'} pt-[4.75rem] sm:px-6 md:pb-10 md:pt-5 lg:px-10 lg:pt-8`}>
        <div className="bg-accent-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-80" aria-hidden="true" />
        <div className="mx-auto max-w-6xl">
          {hasStorageError && (
            <Notice tone="danger" icon={<AlertCircle size={16} />} className="mb-4">
              {storage.loadError ??
                'Could not save to browser storage (it may be full or disabled). Back up now in Data & Settings, then move your data to the larger storage there.'}
            </Notice>
          )}
          <ScrollRestoration />
          <PageBoundary resetKey={pathname}>
            <Outlet />
          </PageBoundary>
        </div>
      </main>

      {group && <BottomNav group={group} isHidden={isKeyboardOpen} />}
      <BackupReminder />
      <UpdatePrompt isHidden={isKeyboardOpen} />
    </div>
  );
};
