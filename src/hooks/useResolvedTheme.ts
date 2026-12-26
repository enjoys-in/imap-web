'use client';

import { useEffect, useState } from 'react';
import { useUiStore } from '@/stores/useUiStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { resolveEffectiveTheme, computeAccentTokens, isValidHexColor } from '@/lib/themes';

export function useResolvedTheme() {
  const mode = useUiStore((s) => s.theme);
  const colorTheme = useGeneralSettingsStore((s) => s.colorTheme || 'default-dark');
  const designStyle = useGeneralSettingsStore((s) => s.designStyle || 'default');
  const surfaceEffect = useGeneralSettingsStore((s) => s.surfaceEffect || 'solid');
  const accentColor = useGeneralSettingsStore((s) => s.accentColor || '#0078d4');
  const scheduleLightStart = useGeneralSettingsStore((s) => s.scheduleLightStart || '07:00');
  const scheduleDarkStart = useGeneralSettingsStore((s) => s.scheduleDarkStart || '19:00');

  const [, setTick] = useState(0);

  useEffect(() => {
    if (mode !== 'system' && mode !== 'scheduled') return;
    const onSystemChange = () => setTick((n) => n + 1);
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (mode === 'system' && mq) {
      mq.addEventListener('change', onSystemChange);
      return () => mq.removeEventListener('change', onSystemChange);
    }
    const timer = window.setInterval(onSystemChange, 60_000);
    return () => window.clearInterval(timer);
  }, [mode]);

  const { isDark, preset } = resolveEffectiveTheme(
    mode,
    colorTheme,
    scheduleLightStart,
    scheduleDarkStart
  );
  const effectiveAccent = isValidHexColor(accentColor) ? accentColor : preset.accentDefault;
  const accentTokens = computeAccentTokens(effectiveAccent, isDark);

  return {
    mode,
    isDark,
    preset,
    designStyle,
    surfaceEffect,
    accentColor: accentTokens.hex,
    accentTokens,
  };
}
