import { MOODS } from '../../data/journal';
import type { MoodLevel } from '../../types';

interface MoodPickerProps {
  value: MoodLevel | undefined;
  onChange: (value: MoodLevel | undefined) => void;
}

/** Five faces; tapping the chosen one again clears it. */
export const MoodPicker = ({ value, onChange }: MoodPickerProps) => (
  <div role="group" aria-label="Mood" className="grid grid-cols-5 gap-1.5">
    {MOODS.map((mood) => {
      const isActive = value === mood.value;
      return (
        <button
          key={mood.value}
          type="button"
          aria-pressed={isActive}
          onClick={() => onChange(isActive ? undefined : mood.value)}
          className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium leading-tight transition ${
            isActive ? 'bg-brand-50 text-brand-700 ring-2 ring-brand-500 dark:text-brand-300' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span className="text-2xl" aria-hidden="true">
            {mood.emoji}
          </span>
          {mood.label}
        </button>
      );
    })}
  </div>
);
