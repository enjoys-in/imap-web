'use client';

import { useCallback, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGeneralSettingsStore, type GeneralSettingsState } from '@/stores/useGeneralSettingsStore';
import { useToastStore } from '@/stores/useToastStore';

type SettingKey = Exclude<keyof GeneralSettingsState, 'updateSettings' | 'resetAppearance'>;
type Draft<K extends SettingKey> = Pick<GeneralSettingsState, K>;

function pick<K extends SettingKey>(state: GeneralSettingsState, keys: readonly K[]): Draft<K> {
  const out = {} as Draft<K>;
  for (const key of keys) out[key] = state[key];
  return out;
}

/**
 * Edit-then-save for a set of general settings. The draft starts from the
 * stored values; `save` writes it back, `discard` drops edits.
 */
export function useSettingsDraft<K extends SettingKey>(keys: readonly K[], savedMessage = 'Settings saved') {
  const stored = useGeneralSettingsStore(useShallow((s) => pick(s, keys)));
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const addToast = useToastStore((s) => s.addToast);
  const [edits, setEdits] = useState<Partial<Draft<K>>>({});

  const draft = useMemo(() => ({ ...stored, ...edits }) as Draft<K>, [stored, edits]);
  const isDirty = useMemo(
    () => (Object.keys(edits) as K[]).some((key) => !Object.is(edits[key], stored[key])),
    [edits, stored]
  );

  const setField = useCallback(<F extends K>(key: F, value: Draft<K>[F]) => {
    setEdits((prev) => ({ ...prev, [key]: value }));
  }, []);

  const save = useCallback(() => {
    updateSettings(edits as Partial<GeneralSettingsState>);
    setEdits({});
    addToast({ title: savedMessage, description: 'Your preferences were updated.', type: 'success' });
  }, [edits, updateSettings, addToast, savedMessage]);

  const discard = useCallback(() => setEdits({}), []);

  return { draft, setField, isDirty, save, discard };
}
