import { DatabaseBackup, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { readBackupState, shouldRemind, writeBackupState } from '../../lib/backup';
import { formatDate, todayKey, toDateKey } from '../../lib/date';
import { Button } from '../../shared/components/Button';
import { Modal } from '../../shared/components/Modal';
import { Notice } from '../../shared/components/Notice';
import { useAppData } from '../../store/AppDataContext';
import { StorageUsageInfo } from './StorageUsageInfo';
import { useBackupNow } from './useBackupNow';
import { LOCAL_WARN_SHARE, useStorageUsage } from './useStorageUsage';

/** iPhone/iPad Safari in a normal tab (not added to the Home Screen). */
const isIosBrowserTab = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) && !(navigator as Navigator & { standalone?: boolean }).standalone;

/**
 * Big reminder on the first page opened each day, shown only when something changed since the last backup on this
 * device. "Back up now" runs the same full backup as Data & Settings.
 */
export const BackupReminder = () => {
  const { data, storage } = useAppData();
  const navigate = useNavigate();
  const backUpNow = useBackupNow();
  const [isOpen, setIsOpen] = useState(false);
  const usage = useStorageUsage(isOpen);

  // Decided once per app start (and again if the day changes while the app stays open); the data is already loaded.
  useEffect(() => {
    const check = () => {
      if (shouldRemind(data, readBackupState())) {
        writeBackupState({ lastPromptDay: todayKey() });
        setIsOpen(true);
      }
    };
    check();
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
    // Only on start and when the tab comes back: re-checking on every edit would pop up mid-typing.
  }, []);

  if (!isOpen) return null;
  const { lastBackupAt } = readBackupState();
  const isLocalFull = storage.mode === 'local' && (usage?.usedShare ?? 0) >= LOCAL_WARN_SHARE;

  const handleBackup = async () => {
    const outcome = await backUpNow();
    if (outcome !== 'cancelled') setIsOpen(false);
  };

  return (
    <Modal
      isOpen
      size="md"
      title={
        <span className="flex items-center gap-2">
          <DatabaseBackup size={20} className="text-brand-700 dark:text-brand-300" /> Back up your data
        </span>
      }
      onClose={() => setIsOpen(false)}
      footer={
        <>
          <Button variant="secondary" onClick={() => setIsOpen(false)}>
            Later
          </Button>
          <Button icon={<DatabaseBackup size={16} />} onClick={handleBackup}>
            Back up now
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-base text-slate-700">
          You have changes that are not in a backup yet
          {lastBackupAt ? ` (last backup ${formatDate(toDateKey(new Date(lastBackupAt)))})` : ' (no backup on this device yet)'}.
        </p>
        <p className="text-sm text-slate-600">
          Your data is stored only in this browser. If the browser data is cleared or the phone is lost, it is gone. Save the backup file to Google
          Drive, OneDrive or another safe place.
        </p>
        <StorageUsageInfo usage={usage} mode={storage.mode} />
        {isLocalFull && (
          <Notice icon={<TriangleAlert size={16} />} size="sm">
            The old storage is almost full.{' '}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => {
                setIsOpen(false);
                navigate('/settings');
              }}
            >
              Move to the larger storage
            </button>{' '}
            in Data & Settings.
          </Notice>
        )}
        {isIosBrowserTab() && (
          <Notice size="sm">On iPhone, Safari may delete site data after 7 days without a visit. Add LifePlan to your Home Screen to keep it.</Notice>
        )}
      </div>
    </Modal>
  );
};
