'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useShortcutBindings } from '@/hooks/useShortcutBindings';
import { createShortcutMatcher, isTypingTarget, runShortcutAction, strokeFromEvent } from '@/lib/shortcuts';

/**
 * App-wide keyboard shortcuts. Keys come from the shortcut registry (preset +
 * user overrides, see useShortcutStore); Escape always closes the cheatsheet.
 */
export function useGlobalKeyboardShortcuts() {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const router = useRouter();
  const bindings = useShortcutBindings();
  const matcher = useMemo(() => createShortcutMatcher(bindings), [bindings]);

  // The listener is attached once; it reads the latest matcher and router from a ref.
  const latest = useRef({ matcher, router });
  useEffect(() => {
    latest.current = { matcher, router };
  }, [matcher, router]);

  useEffect(() => {
    const context = {
      toggleHelp: () => setIsHelpOpen((open) => !open),
      navigate: (href: string) => latest.current.router.push(href),
    };

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsHelpOpen(false);
        latest.current.matcher.reset();
        return;
      }
      // Another handler (a dialog, the key recorder in Settings) already used this key.
      if (e.defaultPrevented || e.isComposing) return;
      if (isTypingTarget(document.activeElement)) return;
      if (useGeneralSettingsStore.getState().keyboardShortcuts === false) return;

      const stroke = strokeFromEvent(e);
      if (!stroke) return;
      const result = latest.current.matcher.feed(stroke, performance.now());
      if (result.type === 'pending') {
        e.preventDefault();
        return;
      }
      if (result.type === 'match' && runShortcutAction(result.actionId, context)) e.preventDefault();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return { isHelpOpen, setIsHelpOpen };
}
