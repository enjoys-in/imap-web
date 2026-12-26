import { APP_EVENTS, dispatchAppEvent } from '@/constants';
import {
  ColorThemeId,
  ThemePreset,
  computeAccentTokens,
  getThemePreset,
  presetBackgrounds,
  readableOn,
  isValidHexColor,
} from './themeCatalog';
import type { DesignStyle, SurfaceEffect } from './stylePresets';
import { applyOverridesToDom, type AppearanceOverrides } from './customization';

export type ThemeMode = 'light' | 'dark' | 'system' | 'scheduled';

export interface AppearanceRuntimeInput extends Omit<AppearanceOverrides, 'fontFamily'> {
  mode: ThemeMode;
  colorTheme: ColorThemeId;
  designStyle: DesignStyle;
  surfaceEffect: SurfaceEffect;
  accentColor: string;
  fontSize: 'small' | 'medium' | 'large';
  /** A FontChoice; legacy `system` is read as `auto`. */
  fontFamily: string;
  density: 'comfortable' | 'compact';
  reduceMotion: boolean;
  highContrast: boolean;
  scheduleLightStart?: string;
  scheduleDarkStart?: string;
}

function parseMinutes(hhmm: string | undefined, fallback: string): number {
  const [hStr, mStr] = (hhmm || fallback).split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function resolveIsDarkMode(
  mode: ThemeMode,
  scheduleLightStart = '07:00',
  scheduleDarkStart = '19:00',
  now: Date = new Date()
): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (mode === 'scheduled') {
    const current = now.getHours() * 60 + now.getMinutes();
    const lightMin = parseMinutes(scheduleLightStart, '07:00');
    const darkMin = parseMinutes(scheduleDarkStart, '19:00');
    return lightMin < darkMin
      ? current < lightMin || current >= darkMin
      : current >= darkMin && current < lightMin;
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return true;
}

export function resolveEffectiveTheme(
  mode: ThemeMode,
  colorTheme: ColorThemeId,
  scheduleLightStart?: string,
  scheduleDarkStart?: string
): { isDark: boolean; preset: ThemePreset } {
  const isDark = resolveIsDarkMode(mode, scheduleLightStart, scheduleDarkStart);
  const chosen = getThemePreset(colorTheme);
  if (chosen.isDark === isDark) {
    return { isDark, preset: chosen };
  }
  const counterpart = getThemePreset(chosen.counterpartId);
  return { isDark, preset: counterpart };
}

export const THEME_VARS_KEY = 'airsend_theme_vars';

function rememberThemeVars(isDark: boolean, theme: ColorThemeId, vars: Record<string, string>): void {
  try {
    localStorage.setItem(THEME_VARS_KEY, JSON.stringify({ isDark, theme, vars }));
  } catch {}
}

export const systemReducesMotion = (): boolean =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export const shouldReduceMotion = (reduceMotion: boolean): boolean => reduceMotion || systemReducesMotion();

export function changeThemeSmoothly(input: AppearanceRuntimeInput): void {
  const canAnimate =
    typeof document.startViewTransition === 'function' &&
    document.visibilityState === 'visible' &&
    !shouldReduceMotion(input.reduceMotion);
  if (!canAnimate) {
    applyAppearanceToDom(input);
    return;
  }
  const transition = document.startViewTransition(() => {
    applyAppearanceToDom(input);
  });
  transition.ready.catch(() => undefined);
  transition.finished.catch(() => undefined);
}

export function applyAppearanceToDom(input: AppearanceRuntimeInput): ThemePreset {
  const { isDark, preset } = resolveEffectiveTheme(
    input.mode,
    input.colorTheme,
    input.scheduleLightStart,
    input.scheduleDarkStart
  );

  if (typeof document === 'undefined') return preset;
  const root = document.documentElement;

  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
  root.dataset.theme = preset.id;
  root.dataset.style = input.designStyle || 'default';
  root.dataset.surface = input.surfaceEffect || 'solid';
  root.dataset.density = input.density || 'comfortable';
  root.dataset.fontSize = input.fontSize || 'medium';
  root.dataset.reduceMotion = shouldReduceMotion(input.reduceMotion) ? 'true' : 'false';
  root.dataset.highContrast = input.highContrast ? 'true' : 'false';

  const effectiveAccent = isValidHexColor(input.accentColor)
    ? input.accentColor
    : preset.accentDefault;
  const accentTokens = computeAccentTokens(effectiveAccent, isDark);

  const vars: Record<string, string> = {
    '--bg-base': preset.bgBase,
    '--bg-surface': preset.bgSurface,
    '--bg-elevated': preset.bgElevated,
    '--bg-hover': preset.bgHover,
    '--bg-active': preset.bgActive,
    '--background': preset.bgBase,
    '--foreground': preset.textPrimary,
    '--border-subtle': preset.border,
    '--border-strong': preset.borderStrong,
    '--text-primary': preset.textPrimary,
    '--text-secondary': preset.textSecondary,
    '--text-muted': preset.textMuted,
    '--accent': accentTokens.hex,
    '--accent-color': accentTokens.hex,
    '--accent-text': readableOn(accentTokens.hex, presetBackgrounds(preset), 5.2, isDark),
    '--accent-hover': accentTokens.hover,
    '--accent-soft': accentTokens.soft,
    '--accent-soft-strong': accentTokens.softStrong,
    '--accent-contrast': accentTokens.contrast,
    '--link-color': preset.linkColor,
    '--selection-bg': accentTokens.softStrong,
    '--email-quote': preset.emailQuote,
    '--header-bg': preset.headerBg,
    '--header-text': preset.headerText,
  };

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
  rememberThemeVars(isDark, preset.id, vars);

  applyOverridesToDom({
    fontFamily: input.fontFamily as AppearanceOverrides['fontFamily'],
    customFontFamily: input.customFontFamily,
    lineHeight: input.lineHeight,
    cornerStyle: input.cornerStyle,
    selectionStyle: input.selectionStyle,
    listLayout: input.listLayout,
  });

  dispatchAppEvent(APP_EVENTS.THEME_CHANGED, { theme: preset.id });
  return preset;
}
