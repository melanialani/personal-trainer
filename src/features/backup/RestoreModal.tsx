import { TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { downloadSafetyCopy } from '../../lib/backup';
import { formatDate, toDateKey } from '../../lib/date';
import { describeOwnerMismatch, hasUserData, type ParsedBackup } from '../../lib/storage';
import { Checkbox } from '../../shared/components/FormFields';
import { Modal } from '../../shared/components/Modal';
import { ModalActions } from '../../shared/components/ModalActions';
import { Notice } from '../../shared/components/Notice';
import { useToast } from '../../shared/components/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import { DataSummary } from './DataSummary';

interface RestoreModalProps {
  backup: ParsedBackup | null;
  onClose: () => void;
  onRestored: () => void;
}

/**
 * Restore = replace everything in this browser with the backup (no merging). A copy of the current data downloads
 * first (on by default), the backup is saved before it is shown, and the toast offers Undo.
 */
export const RestoreModal = ({ backup, onClose, onRestored }: RestoreModalProps) => {
  const { data, replaceAll } = useAppData();
  const showToast = useToast();
  const [isSafetyCopy, setIsSafetyCopy] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (backup) setIsSafetyCopy(true);
  }, [backup]);

  if (!backup) return null;
  const hasCurrent = hasUserData(data);
  const mismatch = describeOwnerMismatch(data, backup.data);

  const handleRestore = async () => {
    const previous = data;
    setIsBusy(true);
    try {
      if (hasCurrent && isSafetyCopy) downloadSafetyCopy(previous);
      await replaceAll(backup.data);
      onRestored();
      showToast('Backup restored', 'success', {
        label: 'Undo',
        onClick: () => {
          replaceAll(previous).then(
            () => showToast('Restore undone'),
            (err: Error) => showToast(`Could not undo: ${err.message}`, 'error'),
          );
        },
      });
    } catch (err) {
      showToast(`Nothing was changed: ${(err as Error).message}`, 'error');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Modal
      isOpen
      title="Restore backup"
      description={
        backup.exportedAt
          ? `Backup from ${formatDate(toDateKey(new Date(backup.exportedAt)))}${backup.appVersion ? ` · LifePlan ${backup.appVersion}` : ''}`
          : 'Backup file'
      }
      onClose={onClose}
      footer={
        <ModalActions onCancel={onClose} onSave={handleRestore} saveLabel={isBusy ? 'Restoring…' : 'Replace my data'} isSaveDisabled={isBusy} />
      }
    >
      {mismatch && (
        <Notice tone="danger" icon={<TriangleAlert size={16} />} className="mb-4">
          <p className="font-semibold">This backup may belong to someone else.</p>
          <p className="mt-1">{mismatch} Restoring deletes the data in this browser and replaces it with the backup.</p>
        </Notice>
      )}
      <p className="mb-2 text-sm font-medium text-slate-700">The backup contains</p>
      <DataSummary data={backup.data} />
      {hasCurrent ? (
        <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-3">
          <p className="text-sm text-slate-700">
            <span className="font-semibold">Everything currently in this browser will be replaced.</span> Records that are not in the backup are deleted.
          </p>
          <Checkbox label="Download a copy of the current data first (recommended)" checked={isSafetyCopy} onChange={setIsSafetyCopy} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">This browser has no data yet, so nothing will be lost.</p>
      )}
    </Modal>
  );
};
