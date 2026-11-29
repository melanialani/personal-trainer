import { useCallback, useEffect, useRef, useState } from 'react';
import { createId } from '../../lib/id';
import { createEntry, findEntry, putEntry } from '../../lib/journal';
import { useAppData } from '../../store/AppDataContext';
import type { JournalEntry } from '../../types';

const SAVE_DELAY_MS = 500;

/**
 * The journal page of one day as an editable draft that saves itself shortly after each change (and right away when
 * the day changes or the page closes). An empty page is not stored.
 */
export const useJournalDay = (date: string) => {
  const { data, update } = useAppData();
  const stored = findEntry(data.journal, date);
  const [draft, setDraft] = useState<JournalEntry>(() => stored ?? createEntry(createId(), date));
  const draftRef = useRef(draft);
  const timerRef = useRef(0);
  const pendingRef = useRef<JournalEntry | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(
    (entry: JournalEntry) => {
      update((current) => ({ ...current, journal: putEntry(current.journal, entry) }));
      pendingRef.current = null;
      setIsSaving(false);
    },
    [update],
  );

  const flush = useCallback(() => {
    window.clearTimeout(timerRef.current);
    if (pendingRef.current) save(pendingRef.current);
  }, [save]);

  // A different day: save what was typed, then load that day's page.
  useEffect(() => {
    flush();
    const next = findEntry(data.journal, date) ?? createEntry(createId(), date);
    draftRef.current = next;
    setDraft(next);
    // Only when the day changes; data changes are synced below.
  }, [date]);

  // Changes made elsewhere (another tab, ticking a commitment from the open list) while nothing is waiting to save.
  useEffect(() => {
    if (!pendingRef.current && stored && stored !== draftRef.current) {
      draftRef.current = stored;
      setDraft(stored);
    }
  }, [stored]);

  useEffect(() => flush, [flush]);

  const change = useCallback(
    (patch: (entry: JournalEntry) => JournalEntry) => {
      const next = { ...patch(draftRef.current), updatedAt: new Date().toISOString() };
      draftRef.current = next;
      pendingRef.current = next;
      setDraft(next);
      setIsSaving(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => save(next), SAVE_DELAY_MS);
    },
    [save],
  );

  return { entry: draft, change, isSaving, isSaved: Boolean(stored) };
};
