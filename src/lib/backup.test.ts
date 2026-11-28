import { beforeEach, describe, expect, it } from 'vitest';
import { buildFullData } from '../test/fullData';
import { BACKUP_STATE_KEY, hasUnsavedChanges, readBackupState, shouldRemind, writeBackupState } from './backup';
import { createEmptyData, dataFingerprint } from './storage';

beforeEach(() => localStorage.clear());

describe('backup reminder', () => {
  const data = buildFullData();

  it('shows when there is data and no backup yet', () => {
    expect(shouldRemind(data, {}, '2026-11-28')).toBe(true);
  });

  it('does not show for a fresh install with no data', () => {
    expect(shouldRemind(createEmptyData(), {}, '2026-11-28')).toBe(false);
  });

  it('does not show when nothing changed since the last backup', () => {
    expect(shouldRemind(data, { fingerprint: dataFingerprint(data) }, '2026-11-28')).toBe(false);
  });

  it('shows again after a change', () => {
    const changed = { ...data, periods: [...data.periods, { id: 'p-3', date: '2026-11-28' }] };
    expect(shouldRemind(changed, { fingerprint: dataFingerprint(data) }, '2026-11-28')).toBe(true);
  });

  it('shows at most once a day', () => {
    expect(shouldRemind(data, { lastPromptDay: '2026-11-28' }, '2026-11-28')).toBe(false);
    expect(shouldRemind(data, { lastPromptDay: '2026-11-27' }, '2026-11-28')).toBe(true);
  });

  it('only reading the Bible does not count as a change', () => {
    const moved = { ...data, bible: { ...data.bible, chapter: 5 } };
    expect(hasUnsavedChanges(moved, { fingerprint: dataFingerprint(data) })).toBe(false);
  });
});

describe('backup state storage', () => {
  it('merges patches and survives garbage', () => {
    writeBackupState({ lastPromptDay: '2026-11-28' });
    writeBackupState({ fingerprint: 'abc' });
    expect(readBackupState()).toEqual({ lastPromptDay: '2026-11-28', fingerprint: 'abc', lastBackupAt: undefined });
    localStorage.setItem(BACKUP_STATE_KEY, '{not json');
    expect(readBackupState()).toEqual({});
    localStorage.setItem(BACKUP_STATE_KEY, '{"fingerprint": 5}');
    expect(readBackupState().fingerprint).toBeUndefined();
  });
});
