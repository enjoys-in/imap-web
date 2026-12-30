import type { CSSProperties } from 'react';
import type { ChatStyle, ChatTheme } from '@enjoys/react-chatbot-plugin';
import type { ThemePreset } from '@/lib/themes';

/**
 * The support chat in AirSend's current look: the theme preset's surfaces and
 * text, the user's accent colour, the app's font. The plugin appends hex alpha
 * to some colours (`#rrggbb33`), so everything it gets is six-digit hex.
 */

export interface SupportPalette {
  dark: boolean;
  accent: string;
  accentInk: string;
  surface: string;
  muted: string;
  ink: string;
  inkMuted: string;
  inkFaint: string;
  border: string;
  hover: string;
}

/** #rgb → #rrggbb; anything that is not hex → the fallback. */
function hex6(value: string | undefined, fallback: string): string {
  const v = (value ?? '').trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(v)) return `#${v.slice(1).split('').map((c) => c + c).join('')}`.toLowerCase();
  return fallback;
}

export function supportPalette(preset: ThemePreset, isDark: boolean, accent: string, accentInk: string): SupportPalette {
  const surface = hex6(preset.bgSurface, isDark ? '#1f1f1f' : '#ffffff');
  return {
    dark: isDark,
    accent: hex6(accent, '#0078d4'),
    accentInk: hex6(accentInk, '#ffffff'),
    surface,
    muted: hex6(preset.bgElevated, isDark ? '#2a2a2a' : '#f3f3f3'),
    ink: hex6(preset.textPrimary, isDark ? '#f5f5f5' : '#1a1a1a'),
    inkMuted: hex6(preset.textSecondary, isDark ? '#b3b3b3' : '#5c5c5c'),
    inkFaint: hex6(preset.textMuted, isDark ? '#808080' : '#8a8a8a'),
    border: hex6(preset.border, isDark ? '#333333' : '#e1e1e1'),
    hover: hex6(preset.bgHover, isDark ? '#2d2d2d' : '#f0f0f0'),
  };
}

export function supportTheme(p: SupportPalette): ChatTheme {
  return {
    mode: p.dark ? 'dark' : 'light',
    primaryColor: p.accent,
    headerBg: p.surface,
    headerText: p.ink,
    bubbleBg: p.muted,
    bubbleText: p.ink,
    userBubbleBg: p.accent,
    userBubbleText: p.accentInk,
    // The app's font (Settings › Appearance) comes from <html>.
    fontFamily: 'inherit',
    borderRadius: '16px',
    windowWidth: 'min(400px, calc(100vw - 24px))',
    windowHeight: 'min(640px, calc(100dvh - 140px))',
  };
}

export function supportStyle(p: SupportPalette): ChatStyle {
  return {
    window: {
      border: `1px solid ${p.border}`,
      boxShadow: p.dark ? '0 24px 60px -16px rgba(0,0,0,0.8)' : '0 2px 6px rgba(0,0,0,0.05), 0 22px 54px -18px rgba(0,0,0,0.22)',
      backgroundColor: p.surface,
    },
    header: { borderBottom: `1px solid ${p.border}`, backgroundColor: p.surface },
    // The logo's own tile colour, so the launcher is the logo (inverted in dark mode).
    launcher: {
      backgroundColor: p.dark ? '#ffffff' : '#000000',
      color: p.dark ? '#000000' : '#ffffff',
      border: `1px solid ${p.border}`,
      boxShadow: '0 10px 24px -8px rgba(0,0,0,0.45)',
      padding: 0,
      overflow: 'hidden',
    },
    inputArea: { borderTop: `1px solid ${p.border}`, backgroundColor: p.surface },
  };
}

/** The plugin reads these variables for its forms, cards and buttons but never sets them. */
export function supportCssVars(p: SupportPalette): CSSProperties {
  return {
    colorScheme: p.dark ? 'dark' : 'light',
    '--cb-bg': p.surface,
    '--cb-ink': p.ink,
    '--cb-ink-muted': p.inkMuted,
    '--cb-ink-faint': p.inkFaint,
    '--cb-border': p.border,
    '--cb-bubble-bg': p.muted,
    '--cb-input-bg': p.muted,
    '--cb-hover': p.hover,
    '--cb-primary': p.accent,
    '--cb-primary-ink': p.accentInk,
    '--cb-user-bubble-text': p.accentInk,
    '--cb-scrollbar': p.border,
    '--cb-scrollbar-hover': p.inkFaint,
  } as CSSProperties;
}

/**
 * Fixes for the plugin's forms (3.3.0: a translucent white card and white
 * Submit text whatever the theme), and its place on phones: above the bottom
 * tab bar (h-14). Hidden while a message is being written: it sat on Send.
 */
export const SUPPORT_CSS = `
.support-chat form {
  background: var(--cb-bg) !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
.support-chat form > div[style*="0.45)"] { color: var(--cb-ink-muted) !important; }
.support-chat form button[type="submit"] { color: var(--cb-primary-ink) !important; }
.support-chat form :is(input, textarea, select)::placeholder { color: var(--cb-ink-faint); }
/* Home's greeting ("Hi …"): the plugin fades it to 0.55 inline, too dim on dark themes. */
.support-chat div[style*="font-size: 24px"][style*="opacity: 0.55"] { opacity: 0.9 !important; }
@media (max-width: 767px) {
  .support-chat button[aria-label="Open chat"] {
    bottom: calc(3.5rem + 0.75rem + env(safe-area-inset-bottom)) !important;
    right: 0.75rem !important;
  }
}
`;
