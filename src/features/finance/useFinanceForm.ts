import { useEffect, useRef, useState } from 'react';
import type { Draft, FieldErrors } from '../../lib/finance';

/**
 * A finance form that saves itself: every change that passes `validate` is saved at once (results update live);
 * an invalid change shows its error and saves nothing, so the results keep showing the last valid numbers.
 */
export const useFinanceForm = <T extends object>(saved: T, validate: (draft: Draft<T>) => FieldErrors<T>, save: (next: T) => void) => {
  const [draft, setDraft] = useState<Draft<T>>(saved as Draft<T>);
  const lastSaved = useRef(saved);

  // Saved data replaced from outside (restore, another tab): show it.
  useEffect(() => {
    if (saved !== lastSaved.current) {
      lastSaved.current = saved;
      setDraft(saved as Draft<T>);
    }
  }, [saved]);

  const setField = <K extends keyof T>(key: K, value: Draft<T>[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (Object.keys(validate(next)).length === 0) {
      lastSaved.current = next as T;
      save(next as T);
    }
  };

  return { draft, errors: validate(draft), setField };
};
