import { describe, expect, it } from 'vitest';
import { PRAYERS } from '../data/prayers';
import { NIGHT_PRAYER_ID } from '../data/journal';
import type { PeriodEntry } from '../types';
import {
  createEntry,
  fillNightPrayer,
  isEntryEmpty,
  openCommitments,
  periodDayStatus,
  putEntry,
  searchJournal,
  setPeriodDay,
  toggleCommitment,
} from './journal';

const TODAY = '2026-11-28';
let counter = 0;
const newId = () => `new-${(counter += 1)}`;
const set = (periods: PeriodEntry[], day: string, isPeriod: boolean) => setPeriodDay(periods, day, isPeriod, 5, newId, TODAY);
const strip = (periods: PeriodEntry[]) => periods.map(({ date, endDate }) => ({ date, endDate }));

describe('period days from the journal: Yes', () => {
  it('today with no period starts an open-ended period (like "Log period")', () => {
    expect(strip(set([], TODAY, true))).toEqual([{ date: TODAY, endDate: undefined }]);
  });

  it('a past day with no period becomes a one-day period', () => {
    expect(strip(set([], '2026-11-20', true))).toEqual([{ date: '2026-11-20', endDate: '2026-11-20' }]);
  });

  it('the day after a logged end extends the period', () => {
    expect(strip(set([{ id: 'a', date: '2026-11-20', endDate: '2026-11-22' }], '2026-11-23', true))).toEqual([{ date: '2026-11-20', endDate: '2026-11-23' }]);
  });

  it('the day before a period moves its start earlier', () => {
    expect(strip(set([{ id: 'a', date: '2026-11-20', endDate: '2026-11-22' }], '2026-11-19', true))).toEqual([{ date: '2026-11-19', endDate: '2026-11-22' }]);
  });

  it('a day between two periods joins them into one', () => {
    const periods = [
      { id: 'a', date: '2026-11-18', endDate: '2026-11-19' },
      { id: 'b', date: '2026-11-21', endDate: '2026-11-23' },
    ];
    expect(strip(set(periods, '2026-11-20', true))).toEqual([{ date: '2026-11-18', endDate: '2026-11-23' }]);
  });

  it('a day already inside a period changes nothing', () => {
    const periods = [{ id: 'a', date: '2026-11-20', endDate: '2026-11-24' }];
    expect(set(periods, '2026-11-22', true)).toBe(periods);
    const ongoing = [{ id: 'b', date: '2026-11-26' }];
    expect(set(ongoing, TODAY, true)).toBe(ongoing);
  });
});

describe('period days from the journal: No', () => {
  it('removes a one-day period', () => {
    expect(set([{ id: 'a', date: '2026-11-20', endDate: '2026-11-20' }], '2026-11-20', false)).toEqual([]);
  });

  it('trims the first or the last day', () => {
    const periods = [{ id: 'a', date: '2026-11-20', endDate: '2026-11-24' }];
    expect(strip(set(periods, '2026-11-20', false))).toEqual([{ date: '2026-11-21', endDate: '2026-11-24' }]);
    expect(strip(set(periods, '2026-11-24', false))).toEqual([{ date: '2026-11-20', endDate: '2026-11-23' }]);
  });

  it('leaves a middle day alone (edit on the Cycle page)', () => {
    const periods = [{ id: 'a', date: '2026-11-20', endDate: '2026-11-24' }];
    expect(set(periods, '2026-11-22', false)).toBe(periods);
    expect(periodDayStatus(periods, '2026-11-22', 5)).toMatchObject({ kind: 'logged', isInterior: true });
  });

  it('ends an ongoing period the day before, or removes it on its first day', () => {
    const ongoing = [{ id: 'a', date: '2026-11-25' }];
    expect(strip(set(ongoing, '2026-11-27', false))).toEqual([{ date: '2026-11-25', endDate: '2026-11-26' }]);
    expect(set(ongoing, '2026-11-25', false)).toEqual([]);
  });

  it('a day outside every period changes nothing', () => {
    const periods = [{ id: 'a', date: '2026-11-20', endDate: '2026-11-22' }];
    expect(set(periods, '2026-11-10', false)).toBe(periods);
  });

  it('Yes then No on the same new day leaves no trace', () => {
    expect(set(set([], '2026-11-15', true), '2026-11-15', false)).toEqual([]);
    expect(set(set([], TODAY, true), TODAY, false)).toEqual([]);
  });
});

describe('journal pages', () => {
  it('an empty page is not kept; a filled one replaces the page of that day', () => {
    const empty = createEntry('e1', TODAY);
    expect(isEntryEmpty(empty)).toBe(true);
    expect(putEntry([], empty)).toEqual([]);
    expect(isEntryEmpty({ ...empty, answers: { feeling: '   ' } })).toBe(true);
    const filled = { ...empty, mood: 4 as const };
    const journal = putEntry([], filled);
    expect(journal).toHaveLength(1);
    const replaced = putEntry(journal, { ...filled, id: 'other-id', answers: { feeling: 'lega' } });
    expect(replaced).toHaveLength(1);
    expect(replaced[0].answers.feeling).toBe('lega');
  });

  it('lists open commitments: overdue first, by due date, undated last; ticking removes them', () => {
    const journal = [
      { ...createEntry('a', '2026-11-20'), commitments: [{ id: 'c1', text: 'later', dueDate: '2026-12-05' }, { id: 'c2', text: 'no date' }] },
      { ...createEntry('b', '2026-11-25'), commitments: [{ id: 'c3', text: 'overdue', dueDate: '2026-11-26' }, { id: 'c4', text: 'done', dueDate: '2026-11-27', doneDate: '2026-11-27' }] },
    ];
    const open = openCommitments(journal, TODAY);
    expect(open.map((item) => item.text)).toEqual(['overdue', 'later', 'no date']);
    expect(open[0]).toMatchObject({ isOverdue: true, entryDate: '2026-11-25' });
    const ticked = toggleCommitment(journal, 'c3', TODAY);
    expect(openCommitments(ticked, TODAY).map((item) => item.text)).toEqual(['later', 'no date']);
    expect(openCommitments(toggleCommitment(ticked, 'c3', TODAY), TODAY)).toHaveLength(3);
  });

  it('search ignores case and accents and looks in answers, commitments and feeling labels', () => {
    const journal = [
      { ...createEntry('a', '2026-11-20'), answers: { happened: 'Ke café bersama Ibu' } },
      { ...createEntry('b', '2026-11-21'), feelings: ['anxious'], commitments: [{ id: 'c', text: 'Doa Rosario' }] },
    ];
    expect(searchJournal(journal, 'CAFE').map((entry) => entry.id)).toEqual(['a']);
    expect(searchJournal(journal, 'rosario').map((entry) => entry.id)).toEqual(['b']);
    expect(searchJournal(journal, 'cemas', { anxious: 'Cemas' }).map((entry) => entry.id)).toEqual(['b']);
    expect(searchJournal(journal, '').map((entry) => entry.id)).toEqual(['b', 'a']);
    expect(searchJournal(journal, 'zzz')).toEqual([]);
  });
});

describe('night prayer', () => {
  const prayer = PRAYERS.find((item) => item.id === NIGHT_PRAYER_ID)!;

  it('exists and has six blanks, matching the journal prompts', () => {
    expect(prayer.text.match(/……/g)).toHaveLength(6);
  });

  it('fills the blanks in order and keeps unanswered ones open', () => {
    const text = fillNightPrayer(prayer.text, { answers: { feeling: 'lelah', grateful: 'anakku\nsehat', needTomorrow: '' } });
    expect(text).toContain('Hari ini aku merasa lelah');
    expect(text).toContain('Terima kasih, Tuhan, untuk anakku sehat');
    expect(text).toContain('Yang paling kuingat dari hari ini adalah ……');
    expect(text).toContain('Untuk besok, aku butuh ……');
    expect(text.match(/……/g)).toHaveLength(4);
  });

  it('adds the request before Amin', () => {
    const text = fillNightPrayer(prayer.text, { answers: { request: 'kesembuhan Ayah' } });
    expect(text.endsWith('Tuhan, aku juga memohon: kesembuhan Ayah\nAmin.')).toBe(true);
    expect(fillNightPrayer(prayer.text, { answers: {} })).toBe(prayer.text);
  });
});
