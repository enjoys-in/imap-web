'use client';

import { useEffect, useRef } from 'react';
import { useComposeStore } from '@/stores/useComposeStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  clearComposeSession,
  hasComposeContent,
  loadComposeSession,
  saveComposeSession,
  toComposeFields,
} from '@/lib/storage/composeSessionStorage';

const SAVE_DEBOUNCE_MS = 600;

/**
 * Settings > Start up > "Reopen unsent messages": keeps the open compose
 * window in storage and reopens it when AirSend loads again.
 */
export function useComposeSessionRestore(enabled: boolean): void {
  const restorePreviousWindows = useGeneralSettingsStore((s) => s.restorePreviousWindows);
  const restored = useRef(false);

  // Reopen once, on the first authenticated render.
  useEffect(() => {
    if (!enabled || restored.current) return;
    restored.current = true;
    const saved = loadComposeSession();
    if (!saved || !restorePreviousWindows || useComposeStore.getState().isOpen || !hasComposeContent(saved)) return;
    const { attachmentCount } = saved;
    useComposeStore.setState({ ...toComposeFields(saved), isOpen: true, isMinimized: false, attachments: [], draftStatus: 'idle' });
    useToastStore.getState().addToast({
      title: 'Unsent message reopened',
      description: attachmentCount
        ? `Attachments (${attachmentCount}) can't be kept between sessions; please attach them again.`
        : 'Your message is open where you left it.',
      type: 'info',
    });
  }, [enabled, restorePreviousWindows]);

  // Keep the saved copy in step with the window; closing (send, discard) removes it.
  useEffect(() => {
    if (!restorePreviousWindows) {
      clearComposeSession();
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = useComposeStore.subscribe((state, prev) => {
      if (!state.isOpen) {
        if (prev.isOpen) clearComposeSession();
        return;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => saveComposeSession(useComposeStore.getState()), SAVE_DEBOUNCE_MS);
    });
    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, [restorePreviousWindows]);
}
