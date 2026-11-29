import { CalendarDays, Handshake, NotebookText } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CYCLE_SYMPTOMS, FEELINGS, JOURNAL_PROMPTS, MOODS } from '../../data/journal';
import { calcCycleStats, cycleCalendarDays } from '../../lib/cycle';
import { formatDate, formatLongDate, todayKey } from '../../lib/date';
import { pluralize } from '../../lib/format';
import { openCommitments, searchJournal, toggleCommitment } from '../../lib/journal';
import { Badge } from '../../shared/components/Badge';
import { Card } from '../../shared/components/Card';
import { EmptyState } from '../../shared/components/EmptyState';
import { SearchInput } from '../../shared/components/FormFields';
import { PageHeader } from '../../shared/components/PageHeader';
import { useUrlParam } from '../../shared/hooks/useUrlState';
import { useAppData } from '../../store/AppDataContext';
import type { JournalEntry } from '../../types';
import { CycleCalendar } from '../cycle/CycleCalendar';

const LABELS: Record<string, string> = Object.fromEntries([...FEELINGS, ...CYCLE_SYMPTOMS].map((item) => [item.id, item.label]));

/** First written answer, as a one-line preview. */
const preview = (entry: JournalEntry) => {
  const prompt = JOURNAL_PROMPTS.find((item) => entry.answers[item.id]?.trim());
  return prompt ? entry.answers[prompt.id].trim().split('\n')[0] : '';
};

/** Calendar shared with Cycle (period days + moods), searchable list of pages, open commitments. */
export const JournalHistoryPage = () => {
  const { data, update } = useAppData();
  const navigate = useNavigate();
  const today = todayKey();
  const [query, setQuery] = useUrlParam('q');

  const stats = useMemo(() => calcCycleStats(data.periods, today), [data.periods, today]);
  const calendarDays = useMemo(() => cycleCalendarDays(data.periods, stats, today), [data.periods, stats, today]);
  const byDate = useMemo(() => new Map(data.journal.map((entry) => [entry.date, entry])), [data.journal]);
  const entries = useMemo(() => searchJournal(data.journal, query, LABELS), [data.journal, query]);
  const open = openCommitments(data.journal, today);
  const showCycle = data.profile?.sex !== 'male';

  const openDay = (day: string) => navigate(day === today ? '/journal' : `/journal?date=${day}`);

  return (
    <>
      <PageHeader title="Calendar & History" description="Your journal pages by day, next to your period days. Tap a day to open its page." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Card title="Calendar" icon={<CalendarDays />} subtitle={showCycle ? 'Mood from the journal, period days from the Cycle log' : 'Mood from the journal'}>
            <CycleCalendar days={showCycle ? calendarDays : new Map()} journal={byDate} onSelectDay={(day) => day <= today && openDay(day)} />
          </Card>

          <Card title="Pages" icon={<NotebookText />} tone="amber" subtitle={pluralize(data.journal.length, 'page')}>
            <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your journal" aria-label="Search journal" />
            {entries.length === 0 ? (
              <EmptyState
                icon={<NotebookText size={22} />}
                title={data.journal.length === 0 ? 'No pages yet' : 'Nothing found'}
                description={data.journal.length === 0 ? 'Write today’s page in Journal → Today.' : 'Try another word.'}
              />
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {entries.map((entry) => {
                  const mood = MOODS.find((item) => item.value === entry.mood);
                  return (
                    <li key={entry.id}>
                      <button type="button" onClick={() => openDay(entry.date)} className="flex w-full items-start gap-3 py-3 text-left hover:bg-slate-50">
                        <span className="w-8 shrink-0 text-center text-2xl" aria-hidden="true">
                          {mood?.emoji ?? '📝'}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-900">{formatLongDate(entry.date)}</span>
                          {preview(entry) && <span className="block truncate text-sm text-slate-600">{preview(entry)}</span>}
                          <span className="mt-1 flex flex-wrap gap-1">
                            {mood && <Badge tone="brand">{mood.label}</Badge>}
                            {[...entry.feelings, ...entry.symptoms].slice(0, 4).map((id) => (
                              <Badge key={id}>{LABELS[id] ?? id}</Badge>
                            ))}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <Card title="Open commitments" icon={<Handshake />} tone="emerald" subtitle={open.length ? pluralize(open.length, 'commitment') : 'All done'}>
          {open.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing open. Add commitments on a journal page.</p>
          ) : (
            <ul className="space-y-2">
              {open.map((item) => (
                <li key={item.id} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-brand-600"
                    checked={false}
                    aria-label={`Done: ${item.text}`}
                    onChange={() => update((current) => ({ ...current, journal: toggleCommitment(current.journal, item.id, today) }))}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-slate-800">{item.text}</span>
                    <span className="text-xs text-slate-500">
                      Written {formatDate(item.entryDate)}
                      {item.dueDate ? ` · due ${formatDate(item.dueDate)}` : ''}
                    </span>
                  </span>
                  {item.isOverdue && <Badge tone="danger">Overdue</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
};
