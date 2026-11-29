import { Mic, MicOff } from 'lucide-react';
import { useDictation } from '../hooks/useDictation';
import { TextArea } from './FormFields';

interface DictationTextAreaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Accessible name (the visible label lives outside). */
  label: string;
  rows?: number;
}

/** A text box with a microphone: tap, speak, and the words are added to the text (Web Speech API). */
export const DictationTextArea = ({ value, onChange, placeholder, label, rows = 3 }: DictationTextAreaProps) => {
  const dictation = useDictation((text) => onChange(value.trim() ? `${value.trimEnd()} ${text}` : text));
  return (
    <div>
      <div className="relative">
        <TextArea
          value={value}
          rows={rows}
          placeholder={placeholder}
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
          className={dictation.isSupported ? 'pr-11' : ''}
        />
        {dictation.isSupported && (
          <button
            type="button"
            onClick={dictation.isListening ? dictation.stop : dictation.start}
            aria-label={dictation.isListening ? `Stop voice typing (${label})` : `Voice typing (${label})`}
            aria-pressed={dictation.isListening}
            title={dictation.isListening ? 'Stop voice typing' : 'Voice typing'}
            className={`absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-lg ${
              dictation.isListening ? 'animate-pulse bg-rose-600 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            {dictation.isListening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>
        )}
      </div>
      {dictation.isListening && <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">Listening… speak now, tap again to stop.</p>}
      {dictation.error && <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">{dictation.error}</p>}
    </div>
  );
};
