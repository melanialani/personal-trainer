import { Search } from 'lucide-react';
import { formatIdNumber, parseMoney } from '../../lib/format';
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export const inputClass =
  'block w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-base text-slate-900 sm:text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string;
  className?: string;
  /**
   * Set when the control is a row of option buttons (Segmented, chips). A <label> would give its name to the first
   * button, so screen readers would read "Breakfast" as "Meal"; a labelled group keeps each option's own name.
   */
  isGroup?: boolean;
  /** Marks the field as required with a red asterisk after the label. */
  required?: boolean;
  children: ReactNode;
}

const RequiredMark = () => (
  <span className="ml-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true">
    *
  </span>
);

export const Field = ({ label, hint, error, className = '', isGroup = false, required = false, children }: FieldProps) => {
  const labelId = useId();
  const note = error ? (
    <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">{error}</span>
  ) : (
    hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>
  );
  if (isGroup) {
    return (
      <div role="group" aria-labelledby={labelId} className={`block ${className}`}>
        <span id={labelId} className="mb-1 block text-xs font-semibold text-slate-600">
          {label}
          {required && <RequiredMark />}
        </span>
        {children}
        {note}
      </div>
    );
  }
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold text-slate-600">
        {label}
        {required && <RequiredMark />}
      </span>
      {children}
      {note}
    </label>
  );
};

export const TextInput = ({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={`${inputClass} ${className}`} {...rest} />
);

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  /** Applied to the wrapper, e.g. `flex-1`. */
  className?: string;
}

/** Text input with a leading search icon. */
export const SearchInput = ({ className = '', ...rest }: SearchInputProps) => (
  <div className={`relative ${className}`}>
    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
    <input className={`${inputClass} pl-9`} {...rest} />
  </div>
);

interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number | '';
  onValueChange: (value: number | '') => void;
  suffix?: string;
}

export const NumberInput = ({ value, onValueChange, suffix, className = '', ...rest }: NumberInputProps) => (
  <div className="relative">
    <input
      type="number"
      inputMode="decimal"
      value={value}
      onChange={(e) => onValueChange(e.target.value === '' ? '' : Number(e.target.value))}
      className={`${inputClass} ${suffix ? 'pr-12' : ''} ${className}`}
      {...rest}
    />
    {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400">{suffix}</span>}
  </div>
);

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number | '';
  onValueChange: (value: number | '') => void;
  prefix?: string;
}

/** Whole-rupiah amount, right-aligned, with Indonesian thousands dots shown while typing (10000 → 10.000). */
export const MoneyInput = ({ value, onValueChange, prefix = 'Rp', className = '', ...rest }: MoneyInputProps) => (
  <div className="relative">
    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs text-slate-400">{prefix}</span>
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={value === '' ? '' : formatIdNumber(value)}
      onChange={(e) => onValueChange(parseMoney(e.target.value))}
      className={`${inputClass} pl-10 text-right tabular-nums ${className}`}
      {...rest}
    />
  </div>
);

interface SelectProps<T extends string> extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> {
  value: T;
  options: { value: T; label: string }[];
  onValueChange: (value: T) => void;
}

export const Select = <T extends string>({ value, options, onValueChange, className = '', ...rest }: SelectProps<T>) => (
  <select value={value} onChange={(e) => onValueChange(e.target.value as T)} className={`${inputClass} ${className}`} {...rest}>
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

export const TextArea = ({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={`${inputClass} ${className}`} rows={3} {...rest} />
);

interface CheckboxProps {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const Checkbox = ({ label, checked, onChange }: CheckboxProps) => (
  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="h-4 w-4 rounded border-slate-300 accent-brand-600"
    />
    {label}
  </label>
);

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Compact single-choice control for small option sets. */
export const Segmented = <T extends string>({ value, options, onChange }: SegmentedProps<T>) => (
  <div className="grid gap-1 rounded-lg bg-slate-100 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        onClick={() => onChange(option.value)}
        className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
          option.value === value ? 'bg-raised text-brand-700 shadow-sm dark:text-brand-300' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);
