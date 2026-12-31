import { useEffect, useRef, useState } from 'react';
import { clearDraft, readDraft, writeDraft } from '../services/workDrafts';

/** useState that survives leaving the page and refreshing. For calculators with no Save button. */
export function useKeptState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readDraft<T>(key)?.value ?? initial);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    writeDraft(key, value);
  }, [key, value]);
  return [value, setValue] as const;
}

/**
 * Reopens an entry form with what was typed after leaving the page or refreshing.
 * Saving or cancelling closes the form, which removes the draft. When the record being edited
 * has since changed (`recordNow`), the draft is dropped so it cannot overwrite newer data.
 */
export function useFormDraft<T>(key: string, open: boolean, value: T, restore: (value: T) => void, recordNow?: (value: T) => unknown) {
  const base = useRef<string | undefined>(undefined);
  const wasOpen = useRef(false);
  const snapshot = (v: T) => recordNow ? JSON.stringify(recordNow(v) ?? null) : undefined;
  useEffect(() => {
    const draft = readDraft<T>(key);
    if (!draft) return;
    if (draft.base !== snapshot(draft.value)) { clearDraft(key); return; }
    restore(draft.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const text = open ? JSON.stringify(value) : '';
  useEffect(() => {
    if (!open) {
      if (wasOpen.current) clearDraft(key);
      wasOpen.current = false;
      return;
    }
    if (!wasOpen.current) base.current = snapshot(value);
    wasOpen.current = true;
    writeDraft(key, value, base.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, text]);
}
