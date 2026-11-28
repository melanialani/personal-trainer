import { JOURNAL_PROMPTS, NIGHT_PRAYER_BLANKS } from '../data/journal';
import type { JournalCommitment, JournalEntry, PeriodEntry } from '../types';
import { addDays, sortByDateAsc, todayKey } from './date';
import { foldAccents } from './format';

export const findEntry = (journal: JournalEntry[], date: string): JournalEntry | undefined => journal.find((entry) => entry.date === date);

export const createEntry = (id: string, date: string, now = new Date()): JournalEntry => ({
  id,
  date,
  feelings: [],
  symptoms: [],
  answers: {},
  commitments: [],
  updatedAt: now.toISOString(),
});

/** True when the user wrote or picked nothing (such a page is not kept). */
export const isEntryEmpty = (entry: JournalEntry): boolean =>
  entry.mood === undefined &&
  entry.flow === undefined &&
  entry.feelings.length === 0 &&
  entry.symptoms.length === 0 &&
  entry.commitments.length === 0 &&
  Object.values(entry.answers).every((text) => !text.trim());

/** Saves `entry` into the journal: replaces the page of that day, drops it when empty. */
export const putEntry = (journal: JournalEntry[], entry: JournalEntry): JournalEntry[] => {
  const others = journal.filter((item) => item.id !== entry.id && item.date !== entry.date);
  return isEntryEmpty(entry) ? others : sortByDateAsc([...others, entry]);
};

export interface OpenCommitment extends JournalCommitment {
  /** Date of the journal page it was written on. */
  entryDate: string;
  isOverdue: boolean;
}

/** Commitments not ticked off yet, from every page: overdue first, then by due date, undated last. */
export const openCommitments = (journal: JournalEntry[], today = todayKey()): OpenCommitment[] =>
  journal
    .flatMap((entry) =>
      entry.commitments
        .filter((item) => !item.doneDate)
        .map((item) => ({ ...item, entryDate: entry.date, isOverdue: Boolean(item.dueDate && item.dueDate < today) })),
    )
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || a.entryDate.localeCompare(b.entryDate));

/** Ticks a commitment off (or back on) wherever it was written. */
export const toggleCommitment = (journal: JournalEntry[], commitmentId: string, today = todayKey()): JournalEntry[] =>
  journal.map((entry) =>
    entry.commitments.some((item) => item.id === commitmentId)
      ? {
          ...entry,
          commitments: entry.commitments.map((item) =>
            item.id === commitmentId ? { ...item, doneDate: item.doneDate ? undefined : today } : item,
          ),
        }
      : entry,
  );

/** Entries whose text, feelings or commitments contain the query (case and accents ignored), newest first. */
export const searchJournal = (journal: JournalEntry[], query: string, labels: Record<string, string> = {}): JournalEntry[] => {
  const needle = foldAccents(query.trim().toLowerCase());
  const sorted = [...journal].sort((a, b) => b.date.localeCompare(a.date));
  if (!needle) return sorted;
  return sorted.filter((entry) => {
    const haystack = [
      ...Object.values(entry.answers),
      ...entry.commitments.map((item) => item.text),
      ...entry.feelings.map((id) => labels[id] ?? id),
      ...entry.symptoms.map((id) => labels[id] ?? id),
    ]
      .join(' ')
      .toLowerCase();
    return foldAccents(haystack).includes(needle);
  });
};

// ---------------------------------------------------------------------------------------------------------------
// Period days from the journal. The journal never stores period days itself: it edits `periods` (start + optional
// end), so the Cycle page and its predictions see the same data.
// ---------------------------------------------------------------------------------------------------------------

export type PeriodDayStatus =
  /** Inside a period with a logged end. `isInterior`: not its first or last day (cannot be switched off here). */
  | { kind: 'logged'; entry: PeriodEntry; isInterior: boolean }
  /** Inside the estimated length of a period with no end logged yet. */
  | { kind: 'ongoing'; entry: PeriodEntry }
  | { kind: 'none' };

export const periodDayStatus = (periods: PeriodEntry[], day: string, averagePeriod: number): PeriodDayStatus => {
  const logged = periods.find((entry) => entry.endDate && day >= entry.date && day <= entry.endDate);
  if (logged) return { kind: 'logged', entry: logged, isInterior: day !== logged.date && day !== logged.endDate };
  const ongoing = periods.find((entry) => !entry.endDate && day >= entry.date && day <= addDays(entry.date, averagePeriod - 1));
  return ongoing ? { kind: 'ongoing', entry: ongoing } : { kind: 'none' };
};

/**
 * Marks `day` as a period day or not and returns the new `periods`.
 * Yes: extends a period that ended the day before or starts the day after (merging two when the day joins them);
 * otherwise starts a new one (open-ended when it is today, a one-day period for a past day).
 * No: trims the first / last day of a logged period, ends an ongoing period the day before, or removes a period that
 * only had this day. A day in the middle of a logged period is left alone (edit it on the Cycle page).
 */
export const setPeriodDay = (
  periods: PeriodEntry[],
  day: string,
  isPeriod: boolean,
  averagePeriod: number,
  newId: () => string,
  today = todayKey(),
): PeriodEntry[] => {
  const status = periodDayStatus(periods, day, averagePeriod);
  if (isPeriod) {
    if (status.kind !== 'none') return periods;
    const before = periods.find((entry) => entry.endDate === addDays(day, -1));
    const after = periods.find((entry) => entry.date === addDays(day, 1));
    if (before && after) {
      return periods.filter((entry) => entry.id !== after.id).map((entry) => (entry.id === before.id ? { ...before, endDate: after.endDate } : entry));
    }
    if (before) return periods.map((entry) => (entry.id === before.id ? { ...before, endDate: day } : entry));
    if (after) return periods.map((entry) => (entry.id === after.id ? { ...after, date: day } : entry));
    return sortByDateAsc([...periods, day >= today ? { id: newId(), date: day } : { id: newId(), date: day, endDate: day }]);
  }

  if (status.kind === 'none') return periods;
  const { entry } = status;
  if (status.kind === 'ongoing') {
    if (day === entry.date) return periods.filter((item) => item.id !== entry.id);
    return periods.map((item) => (item.id === entry.id ? { ...entry, endDate: addDays(day, -1) } : item));
  }
  if (status.isInterior) return periods;
  if (entry.date === entry.endDate) return periods.filter((item) => item.id !== entry.id);
  if (day === entry.date) return periods.map((item) => (item.id === entry.id ? { ...entry, date: addDays(day, 1) } : item));
  return periods.map((item) => (item.id === entry.id ? { ...entry, endDate: addDays(day, -1) } : item));
};

// ---------------------------------------------------------------------------------------------------------------

const BLANK = '……';

/**
 * The night prayer with the day's answers in its blanks ("……"), in `NIGHT_PRAYER_BLANKS` order. Unanswered blanks
 * stay open. The day's request ("Permohonanku") is added as its own stanza before "Amin.".
 */
export const fillNightPrayer = (prayerText: string, entry: Pick<JournalEntry, 'answers'>): string => {
  let index = 0;
  let text = prayerText.replace(new RegExp(BLANK, 'g'), () => {
    const promptId = NIGHT_PRAYER_BLANKS[index];
    index += 1;
    const answer = promptId ? entry.answers[promptId]?.trim().replace(/\s*\n\s*/g, ' ') : '';
    return answer || BLANK;
  });
  const request = entry.answers.request?.trim().replace(/\s*\n\s*/g, ' ');
  if (request) text = text.replace(/\nAmin\.\s*$/, `\n\nTuhan, aku juga memohon: ${request}\nAmin.`);
  return text;
};

/** Prompt id → label, for search and summaries. */
export const PROMPT_LABELS: Record<string, string> = Object.fromEntries(JOURNAL_PROMPTS.map((prompt) => [prompt.id, prompt.label]));
