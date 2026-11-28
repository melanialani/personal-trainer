import { Database, DatabaseBackup, Download, HardDrive, Palette, RotateCcw, ShieldCheck, Sparkles, TriangleAlert, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { hasUnsavedChanges, readBackupState, type BackupState } from '../../lib/backup';
import { formatDate, toDateKey } from '../../lib/date';
import { isPersistentStorage, requestPersistentStorage } from '../../lib/persistence';
import { APP_VERSION, createEmptyData, parseBackupFile, type ParsedBackup } from '../../lib/storage';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { useConfirm } from '../../shared/components/ConfirmProvider';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { ThemeSegmented } from '../../shared/components/ThemeToggle';
import { useToast } from '../../shared/components/ToastProvider';
import { useLoadSampleData } from '../../shared/hooks/useLoadSampleData';
import { useAppData } from '../../store/AppDataContext';
import { DataSummary } from '../backup/DataSummary';
import { RestoreModal } from '../backup/RestoreModal';
import { StorageUsageInfo } from '../backup/StorageUsageInfo';
import { useBackupNow } from '../backup/useBackupNow';
import { LOCAL_WARN_SHARE, useStorageUsage } from '../backup/useStorageUsage';

const formatDateTime = (iso: string) => {
  const date = new Date(iso);
  return `${formatDate(toDateKey(date))}, ${date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
};

export const SettingsPage = () => {
  const { data, storage, replaceAll, migrateStorage, deleteLegacyCopy } = useAppData();
  const confirm = useConfirm();
  const showToast = useToast();
  const loadSampleData = useLoadSampleData();
  const backUpNow = useBackupNow();
  const usage = useStorageUsage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<ParsedBackup | null>(null);
  const [backupState, setBackupState] = useState<BackupState>(readBackupState);
  const [isProtected, setIsProtected] = useState<boolean | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    void isPersistentStorage().then(setIsProtected);
  }, []);

  const handleBackup = async () => {
    await backUpNow();
    setBackupState(readBackupState());
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPendingRestore(parseBackupFile(await file.text()));
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleMigrate = async () => {
    setIsBusy(true);
    try {
      await migrateStorage();
      setIsProtected(await requestPersistentStorage());
      showToast('Data moved to the larger storage');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteLegacy = async () => {
    const isConfirmed = await confirm({
      title: 'Delete the old copy?',
      message: 'Your data already lives in the larger storage; this removes the leftover copy in the old storage. Back up first if you are unsure.',
      confirmLabel: 'Delete old copy',
      isDestructive: true,
    });
    if (!isConfirmed) return;
    try {
      deleteLegacyCopy();
      showToast('Old copy deleted');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleProtect = async () => {
    const granted = await requestPersistentStorage();
    setIsProtected(granted);
    showToast(granted ? 'Storage is protected' : 'The browser did not allow it. Back up regularly instead.', granted ? 'success' : 'error');
  };

  const handleReset = async () => {
    const isConfirmed = await confirm({
      title: 'Delete all data?',
      message: 'Your profile, logs, plans and Bible highlights/notes will be permanently removed from this browser. Back up first if you might need them.',
      confirmLabel: 'Delete everything',
      isDestructive: true,
    });
    if (!isConfirmed) return;
    try {
      await replaceAll(createEmptyData());
      showToast('All data deleted');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const isUnsaved = hasUnsavedChanges(data, backupState);
  const isLocalFull = storage.mode === 'local' && (usage?.usedShare ?? 0) >= LOCAL_WARN_SHARE;

  return (
    <>
      <PageHeader title="Data & Settings" description="Everything is stored only in this browser. Back up to keep a copy and to move to another device." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Backup" icon={<DatabaseBackup />} subtitle="One file with all your data; restore it on any device or browser">
          <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            {backupState.lastBackupAt ? `Last backup on this device: ${formatDateTime(backupState.lastBackupAt)}` : 'No backup made on this device yet.'}
            {isUnsaved && <Badge tone="warning">Changes not backed up</Badge>}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button icon={<Download size={16} />} onClick={handleBackup}>
              Back up now
            </Button>
            <Button variant="secondary" icon={<Upload size={16} />} onClick={() => fileInputRef.current?.click()}>
              Restore from backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              data-testid="restore-file-input"
              onChange={handleFileChange}
            />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            On a phone, Back up now opens the share menu when the browser allows it, so you can save the file straight to Google Drive or
            OneDrive; otherwise the file downloads. Keep backups somewhere outside this browser.
          </p>
        </Card>

        <Card icon={<HardDrive size={16} />} tone="sky" title="Storage" subtitle={storage.mode === 'indexeddb' ? 'Large storage (IndexedDB)' : 'Old storage (localStorage)'}>
          <StorageUsageInfo usage={usage} mode={storage.mode} />
          {storage.mode === 'local' && (
            <div className="mt-3 space-y-2">
              {isLocalFull && (
                <Notice icon={<TriangleAlert size={16} />} size="sm">
                  The old storage is getting full. Move your data to the larger storage so new entries keep saving.
                </Notice>
              )}
              <p className="text-xs text-slate-500">
                The old storage holds about 5 MB. Moving copies your data to the larger storage, checks the copy, and keeps the old copy as a spare.
              </p>
              <Button size="sm" icon={<Database size={16} />} onClick={handleMigrate} disabled={isBusy || storage.loadError !== null}>
                {isBusy ? 'Moving…' : 'Move data to the larger storage'}
              </Button>
            </div>
          )}
          {storage.mode === 'indexeddb' && storage.hasLegacyCopy && (
            <div className="mt-3 space-y-2">
              <p className="text-xs text-slate-500">A spare copy from before the move is still in the old storage.</p>
              <Button size="sm" variant="secondary" onClick={handleDeleteLegacy}>
                Delete old copy
              </Button>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-sm">
            <ShieldCheck size={16} className={isProtected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
            <span className="text-slate-600">{isProtected ? 'Protected from automatic cleanup' : 'The browser may clear this data when space runs low'}</span>
            {isProtected === false && (
              <Button size="sm" variant="ghost" onClick={handleProtect}>
                Protect
              </Button>
            )}
          </div>
        </Card>

        <Card icon={<Database size={16} />} tone="emerald" title="Stored in this browser" subtitle={`LifePlan version ${APP_VERSION}`}>
          <DataSummary data={data} />
        </Card>

        <Card title="Appearance" icon={<Palette />} tone="violet" subtitle="System follows your phone or computer setting. Saved on this device only.">
          <div className="max-w-xs">
            <ThemeSegmented />
          </div>
        </Card>

        <Card title="Sample data" icon={<Sparkles />} tone="amber" subtitle="Explore the app with six weeks of realistic example data">
          <Button variant="secondary" icon={<Sparkles size={16} />} onClick={loadSampleData}>
            Load sample data
          </Button>
        </Card>

        <Card title="Danger zone" icon={<TriangleAlert />} tone="rose">
          <Button variant="danger" icon={<RotateCcw size={16} />} onClick={handleReset}>
            Delete all data
          </Button>
        </Card>
      </div>

      <RestoreModal
        backup={pendingRestore}
        onClose={() => setPendingRestore(null)}
        onRestored={() => {
          setPendingRestore(null);
          setBackupState(readBackupState());
        }}
      />
      <p className="mt-6 text-center text-xs text-slate-400">LifePlan v{APP_VERSION}</p>
    </>
  );
};
