import type { AppData } from '../types';
import { todayKey } from './date';
import { backupFileName, dataFingerprint, hasUserData, serializeBackup } from './storage';

/** Per-device backup bookkeeping (not part of backups): localStorage `fitplan:backup`. */
export const BACKUP_STATE_KEY = 'fitplan:backup';

export interface BackupState {
  /** ISO time of the last backup made on this device. */
  lastBackupAt?: string;
  /** `dataFingerprint` of the data at that backup. */
  fingerprint?: string;
  /** Day (YYYY-MM-DD) the reminder was last shown, so it appears at most once a day. */
  lastPromptDay?: string;
}

export const readBackupState = (): BackupState => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(BACKUP_STATE_KEY) ?? '{}');
    if (typeof parsed !== 'object' || parsed === null) return {};
    const state = parsed as Record<string, unknown>;
    const pick = (key: string) => (typeof state[key] === 'string' ? (state[key] as string) : undefined);
    return { lastBackupAt: pick('lastBackupAt'), fingerprint: pick('fingerprint'), lastPromptDay: pick('lastPromptDay') };
  } catch {
    return {};
  }
};

export const writeBackupState = (patch: Partial<BackupState>): BackupState => {
  const next = { ...readBackupState(), ...patch };
  try {
    localStorage.setItem(BACKUP_STATE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: the reminder may simply show again.
  }
  return next;
};

/** True when there are records that changed since the last backup on this device. */
export const hasUnsavedChanges = (data: AppData, state: BackupState): boolean =>
  hasUserData(data) && state.fingerprint !== dataFingerprint(data);

/** The reminder shows once a day, and only when something changed since the last backup. */
export const shouldRemind = (data: AppData, state: BackupState, today = todayKey()): boolean =>
  state.lastPromptDay !== today && hasUnsavedChanges(data, state);

export type BackupOutcome = 'shared' | 'downloaded' | 'cancelled';

export const downloadFile = (text: string, fileName: string): void => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoke later: some browsers start the download only after the click handler returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

const isTouchDevice = () => typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

/**
 * Hands the full backup to the user. On phones that can share files (e.g. iPhone) the share sheet opens, so the file
 * can go straight to Google Drive, OneDrive, Files…; elsewhere it downloads. Records the backup unless cancelled.
 */
export const deliverBackup = async (data: AppData): Promise<BackupOutcome> => {
  const text = serializeBackup(data);
  const fileName = backupFileName();
  let outcome: BackupOutcome = 'downloaded';
  const file = typeof File === 'function' ? new File([text], fileName, { type: 'application/json' }) : null;
  if (file && isTouchDevice() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'LifePlan backup' });
      outcome = 'shared';
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'cancelled';
      downloadFile(text, fileName);
    }
  } else {
    downloadFile(text, fileName);
  }
  writeBackupState({ lastBackupAt: new Date().toISOString(), fingerprint: dataFingerprint(data) });
  return outcome;
};

/** Saves a copy of the current data before a restore replaces it (always a plain download). */
export const downloadSafetyCopy = (data: AppData): void => downloadFile(serializeBackup(data), backupFileName('lifeplan-before-restore'));
