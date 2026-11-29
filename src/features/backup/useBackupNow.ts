import { useCallback } from 'react';
import { deliverBackup, type BackupOutcome } from '../../lib/backup';
import { useToast } from '../../shared/components/ToastProvider';
import { useAppData } from '../../store/AppDataContext';

/** Makes a full backup of the current data (share sheet on phones that support it, else a download). */
export const useBackupNow = () => {
  const { data } = useAppData();
  const showToast = useToast();
  return useCallback(async (): Promise<BackupOutcome> => {
    try {
      const outcome = await deliverBackup(data);
      if (outcome === 'shared') showToast('Backup shared');
      if (outcome === 'downloaded') showToast('Backup downloaded — keep the file somewhere safe');
      return outcome;
    } catch (err) {
      showToast(`Backup failed: ${(err as Error).message}`, 'error');
      return 'cancelled';
    }
  }, [data, showToast]);
};
