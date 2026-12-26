'use client';

import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useUiStore } from '@/stores/useUiStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { applyAppearanceToDom, changeThemeSmoothly } from '@/lib/themes/applyTheme';
import { getTranslationCatalog } from '@/lib/i18n/translations';

export function ThemeSyncBridge() {
  const mode = useUiStore((s) => s.theme);
  const hasApplied = useRef(false);
  const language = useGeneralSettingsStore((s) => s.language);
  const settings = useGeneralSettingsStore(
    useShallow((s) => ({
      colorTheme: s.colorTheme || 'default-dark',
      designStyle: s.designStyle || 'default',
      surfaceEffect: s.surfaceEffect || 'solid',
      accentColor: s.accentColor || '#0078d4',
      fontSize: s.fontSize || 'medium',
      fontFamily: s.fontFamily || 'auto',
      customFontFamily: s.customFontFamily || '',
      lineHeight: s.lineHeight || 'normal',
      cornerStyle: s.cornerStyle || 'auto',
      selectionStyle: s.selectionStyle || 'auto',
      listLayout: s.listLayout || 'auto',
      density: s.density || 'comfortable',
      reduceMotion: Boolean(s.reduceMotion),
      highContrast: Boolean(s.highContrast),
      scheduleLightStart: s.scheduleLightStart || '07:00',
      scheduleDarkStart: s.scheduleDarkStart || '19:00',
    }))
  );

  useEffect(() => {
    const t = getTranslationCatalog(language);
    document.documentElement.lang = t.lang;
    document.documentElement.dir = t.dir;
  }, [language]);

  useEffect(() => {
    const sync = () => {
      applyAppearanceToDom({ mode, ...settings });
    };

    if (hasApplied.current) changeThemeSmoothly({ mode, ...settings });
    else sync();
    hasApplied.current = true;

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    if (mode === 'system' && mq) {
      mq.addEventListener('change', sync);
    }

    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    motion?.addEventListener('change', sync);

    let timer: number | undefined;
    if (mode === 'scheduled') {
      timer = window.setInterval(sync, 60_000);
      document.addEventListener('visibilitychange', sync);
    }

    return () => {
      motion?.removeEventListener('change', sync);
      if (mq) mq.removeEventListener('change', sync);
      if (timer) window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [mode, settings]);

  return null;
}
