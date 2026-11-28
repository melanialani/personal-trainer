import { HandHeart, Settings2, Smile } from 'lucide-react';
import { FEELINGS, JOURNAL_PROMPTS, JOURNAL_SECTIONS, NIGHT_PRAYER_ID } from '../../data/journal';
import { PRAYERS } from '../../data/prayers';
import { isDateKey, todayKey } from '../../lib/date';
import { fillNightPrayer } from '../../lib/journal';
import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { Chip } from '../../shared/components/Chip';
import { DateNav } from '../../shared/components/DateNav';
import { DictationTextArea } from '../../shared/components/DictationTextArea';
import { PageHeader } from '../../shared/components/PageHeader';
import { useUrlModal, useUrlParam } from '../../shared/hooks/useUrlState';
import type { Tone } from '../../shared/tones';
import { useAppData } from '../../store/AppDataContext';
import { PrayerModal } from '../prayers/PrayerModal';
import { WaterReminder } from '../water/WaterReminder';
import { BodyCard } from './BodyCard';
import { CommitmentsCard } from './CommitmentsCard';
import { MoodPicker } from './MoodPicker';
import { PromptSettingsModal } from './PromptSettingsModal';
import { useJournalDay } from './useJournalDay';

const SECTION_TONES: Tone[] = ['amber', 'pink', 'violet', 'sky'];
const NIGHT_PRAYER = PRAYERS.find((prayer) => prayer.id === NIGHT_PRAYER_ID);

/**
 * One page per day: mood, feelings, period and weight, the writing prompts (from the night prayer the user shared),
 * and commitments. Saves itself as you type; the day is in the URL (`?date=`).
 */
export const JournalTodayPage = () => {
  const { data } = useAppData();
  const today = todayKey();
  const [dateParam, setDateParam] = useUrlParam('date', today);
  const date = isDateKey(dateParam) ? dateParam : today;
  const { entry, change, isSaving, isSaved } = useJournalDay(date);
  const settings = useUrlModal('questions');
  const prayer = useUrlModal('pray');
  const hidden = data.journalPrefs.hiddenPrompts;
  // A hidden prompt still shows on a day where something was written under it.
  const visible = JOURNAL_PROMPTS.filter((prompt) => !hidden.includes(prompt.id) || entry.answers[prompt.id]?.trim());
  const filledPrayer = NIGHT_PRAYER ? { ...NIGHT_PRAYER, text: fillNightPrayer(NIGHT_PRAYER.text, entry) } : null;

  const setAnswer = (id: string, text: string) => change((current) => ({ ...current, answers: { ...current.answers, [id]: text } }));

  return (
    <>
      <PageHeader
        title="Journal"
        description="Mood, what happened, reflection and commitments — one page per day, saved on this device."
        actions={
          <div className="flex gap-2">
            {filledPrayer && (
              <Button variant="secondary" icon={<HandHeart size={16} />} onClick={() => prayer.open('1')}>
                Pray it
              </Button>
            )}
            <Button variant="ghost" icon={<Settings2 size={16} />} onClick={() => settings.open('1')}>
              Questions
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <DateNav date={date} onChange={(next) => setDateParam(next, { push: false })} />
        <p className="text-xs text-slate-500" role="status" aria-live="polite">
          {isSaving ? 'Saving…' : isSaved ? 'Saved' : 'Nothing written yet'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card title="Suasana hati" icon={<Smile />} tone="amber">
            <MoodPicker value={entry.mood} onChange={(mood) => change((current) => ({ ...current, mood }))} />
            <p className="mb-2 mt-4 text-xs font-semibold text-slate-600">Perasaanku</p>
            <div className="flex flex-wrap gap-1.5">
              {FEELINGS.map((feeling) => (
                <Chip
                  key={feeling.id}
                  isActive={entry.feelings.includes(feeling.id)}
                  onClick={() =>
                    change((current) => ({
                      ...current,
                      feelings: current.feelings.includes(feeling.id) ? current.feelings.filter((id) => id !== feeling.id) : [...current.feelings, feeling.id],
                    }))
                  }
                >
                  {feeling.label}
                </Chip>
              ))}
            </div>
          </Card>

          <BodyCard entry={entry} change={change} />

          {JOURNAL_SECTIONS.map((section, index) => {
            const prompts = visible.filter((prompt) => prompt.section === section.id);
            if (prompts.length === 0) return null;
            return (
              <Card key={section.id} title={section.title} tone={SECTION_TONES[index % SECTION_TONES.length]}>
                <div className="space-y-4">
                  {prompts.map((prompt) => (
                    <div key={prompt.id}>
                      <p className="mb-1 text-sm font-semibold text-slate-700">{prompt.label}</p>
                      <DictationTextArea
                        label={prompt.label}
                        value={entry.answers[prompt.id] ?? ''}
                        placeholder={prompt.placeholder}
                        onChange={(text) => setAnswer(prompt.id, text)}
                      />
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>

        <div className="space-y-5">
          <CommitmentsCard key={date} entry={entry} change={change} />
          <WaterReminder />
        </div>
      </div>

      <PromptSettingsModal isOpen={settings.value !== null} onClose={settings.close} />
      <PrayerModal prayer={prayer.value && filledPrayer ? filledPrayer : null} onClose={prayer.close} />
    </>
  );
};
