import { RefreshCw } from 'lucide-react';
import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '../shared/components/Button';
import { useToast } from '../shared/components/ToastProvider';

/** How often an open tab checks for a new version. */
const UPDATE_CHECK_MS = 60 * 60 * 1000;

/**
 * Registers the service worker (production builds). A new version waits until the user taps Reload, so nothing
 * reloads while they are typing; "Later" keeps the current version until the next visit.
 */
export const UpdatePrompt = ({ isHidden }: { isHidden: boolean }) => {
  const showToast = useToast();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registration) => {
      if (registration) window.setInterval(() => void registration.update(), UPDATE_CHECK_MS);
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    showToast('LifePlan now works offline on this device');
    setOfflineReady(false);
  }, [offlineReady, setOfflineReady, showToast]);

  if (!needRefresh || isHidden) return null;
  return (
    <div
      role="status"
      className="no-print fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 rounded-2xl border border-slate-200 bg-raised p-3 shadow-lg md:inset-x-auto md:bottom-4 md:right-4 md:w-96"
    >
      <RefreshCw size={18} className="shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm text-slate-700">A new version of LifePlan is ready.</p>
      <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
        Later
      </Button>
      <Button size="sm" onClick={() => void updateServiceWorker(true)}>
        Reload
      </Button>
    </div>
  );
};
