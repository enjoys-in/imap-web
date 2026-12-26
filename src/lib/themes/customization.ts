import type { DesignStyle } from './stylePresets';

/**
 * Appearance overrides layered on top of the chosen Look/Style.
 * Every option has an `auto` value meaning "use what the Look/Style defines",
 * so switching styles keeps working while explicit choices stick.
 */

export type FontChoice =
  | 'auto'
  | 'native'
  | 'segoe'
  | 'sf'
  | 'roboto'
  | 'inter'
  | 'geist'
  | 'serif'
  | 'mono'
  | 'custom';
export type LineHeightChoice = 'tight' | 'normal' | 'relaxed';
export type CornerStyle = 'auto' | 'sharp' | 'standard' | 'rounded' | 'pill';
export type SelectionStyle = 'auto' | 'filled' | 'soft' | 'stripe' | 'outline';
export type ListLayout = 'auto' | 'flat' | 'cards';

export const CUSTOM_CSS_MAX_LENGTH = 20_000;
const CUSTOM_FONT_MAX_LENGTH = 200;

const GEIST = 'var(--font-geist-sans)';

export const FONT_STACKS: Record<Exclude<FontChoice, 'auto' | 'custom'>, string> = {
  native: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Ubuntu, sans-serif',
  segoe: `"Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", ${GEIST}, Tahoma, sans-serif`,
  sf: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Helvetica Neue", ${GEIST}, sans-serif`,
  roboto: `"Google Sans Text", "Google Sans", Roboto, ${GEIST}, Arial, sans-serif`,
  inter: `Inter, "Inter Variable", ${GEIST}, -apple-system, BlinkMacSystemFont, sans-serif`,
  geist: `${GEIST}, "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif`,
  serif: 'Charter, "Bitstream Charter", Georgia, Cambria, "Times New Roman", serif',
  mono: 'var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

/** The font each Look/Style uses when the font choice is `auto`. */
export const STYLE_FONT: Record<DesignStyle, Exclude<FontChoice, 'auto' | 'custom'>> = {
  default: 'geist',
  windows: 'segoe',
  apple: 'sf',
  google: 'roboto',
  outlook: 'segoe',
  proton: 'inter',
};

export const FONT_OPTIONS: readonly { value: FontChoice; label: string; hint: string }[] = [
  { value: 'auto', label: 'Match Look/Style', hint: 'Follows the selected style' },
  { value: 'native', label: 'System UI', hint: 'Your OS default face' },
  { value: 'segoe', label: 'Segoe UI', hint: 'Windows · Outlook' },
  { value: 'sf', label: 'San Francisco', hint: 'Apple · macOS' },
  { value: 'roboto', label: 'Google Sans / Roboto', hint: 'Gmail · Material' },
  { value: 'inter', label: 'Inter', hint: 'Proton · Modern' },
  { value: 'geist', label: 'Geist', hint: 'AirSend default' },
  { value: 'serif', label: 'Editorial Serif', hint: 'Charter / Georgia' },
  { value: 'mono', label: 'Monospace', hint: 'Geist Mono' },
  { value: 'custom', label: 'Custom…', hint: 'Any installed font' },
];

const FONT_VALUES = new Set<string>(FONT_OPTIONS.map((o) => o.value));

/** Older settings stored `system` for "the style's sans" — that is `auto` now. */
export function normalizeFontChoice(value: unknown): FontChoice {
  if (value === 'system' || typeof value !== 'string' || !FONT_VALUES.has(value)) return 'auto';
  return value as FontChoice;
}

/**
 * A user-typed font-family list, limited to names, quotes, commas and spaces so it
 * cannot break out of the declaration it is placed in.
 */
export function sanitizeFontFamily(raw: string): string {
  let clean = String(raw ?? '')
    .replace(/[^\p{L}\p{N} ,'"_-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, CUSTOM_FONT_MAX_LENGTH);
  // An unbalanced quote would make the whole declaration invalid.
  for (const quote of ['"', "'"]) {
    if (clean.split(quote).length % 2 === 0) clean = clean.split(quote).join('');
  }
  return clean.replace(/^[\s,]+|[\s,]+$/g, '');
}

/** The CSS font stack to force, or null to let the Look/Style decide. */
export function resolveFontOverride(choice: FontChoice, customFont: string): string | null {
  if (choice === 'auto') return null;
  if (choice === 'custom') {
    const clean = sanitizeFontFamily(customFont);
    return clean ? `${clean}, ${FONT_STACKS.native}` : null;
  }
  return FONT_STACKS[choice];
}

/** The stack actually in effect, for previews. */
export function resolveEffectiveFont(choice: FontChoice, customFont: string, style: DesignStyle): string {
  return resolveFontOverride(choice, customFont) ?? FONT_STACKS[STYLE_FONT[style] ?? 'geist'];
}

/**
 * Geometry tokens. `--r-*` drive the tagged chrome (search, nav, buttons, cards,
 * message rows); `--radius*` re-scale every Tailwind `rounded-*` utility.
 */
export const CORNER_PRESETS: Record<Exclude<CornerStyle, 'auto'>, Record<string, string>> = {
  sharp: {
    '--r-ctl': '2px', '--r-nav': '2px', '--r-search': '2px', '--r-btn': '2px', '--r-card': '3px', '--r-row': '2px',
    '--radius': '2px', '--radius-xs': '1px', '--radius-sm': '2px', '--radius-md': '2px',
    '--radius-lg': '3px', '--radius-xl': '4px', '--radius-2xl': '4px', '--radius-3xl': '6px',
  },
  standard: {
    '--r-ctl': '4px', '--r-nav': '4px', '--r-search': '4px', '--r-btn': '4px', '--r-card': '8px', '--r-row': '6px',
    '--radius': '0.25rem', '--radius-xs': '0.125rem', '--radius-sm': '0.25rem', '--radius-md': '0.375rem',
    '--radius-lg': '0.5rem', '--radius-xl': '0.75rem', '--radius-2xl': '1rem', '--radius-3xl': '1.5rem',
  },
  rounded: {
    '--r-ctl': '8px', '--r-nav': '10px', '--r-search': '10px', '--r-btn': '10px', '--r-card': '14px', '--r-row': '12px',
    '--radius': '0.5rem', '--radius-xs': '0.25rem', '--radius-sm': '0.5rem', '--radius-md': '0.625rem',
    '--radius-lg': '0.875rem', '--radius-xl': '1.125rem', '--radius-2xl': '1.5rem', '--radius-3xl': '2rem',
  },
  pill: {
    '--r-ctl': '9999px', '--r-nav': '9999px', '--r-search': '9999px', '--r-btn': '9999px', '--r-card': '18px', '--r-row': '16px',
    '--radius': '0.75rem', '--radius-xs': '0.375rem', '--radius-sm': '0.5rem', '--radius-md': '0.75rem',
    '--radius-lg': '1rem', '--radius-xl': '1.25rem', '--radius-2xl': '1.75rem', '--radius-3xl': '2.25rem',
  },
};

export const CORNER_TOKEN_NAMES: readonly string[] = Object.keys(CORNER_PRESETS.standard);

/** Custom CSS is placed in a <style> via textContent; this only bounds its size. */
export function sanitizeCustomCss(raw: unknown): string {
  return typeof raw === 'string' ? raw.slice(0, CUSTOM_CSS_MAX_LENGTH) : '';
}

export const CUSTOM_CSS_STYLE_ID = 'airsend-custom-css';

export interface AppearanceOverrides {
  fontFamily: FontChoice;
  customFontFamily: string;
  lineHeight: LineHeightChoice;
  cornerStyle: CornerStyle;
  selectionStyle: SelectionStyle;
  listLayout: ListLayout;
  customCss: string;
}

/** Applies the overrides to <html>; safe to call repeatedly. */
export function applyOverridesToDom(o: AppearanceOverrides): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const font = resolveFontOverride(normalizeFontChoice(o.fontFamily), o.customFontFamily);
  if (font) root.style.setProperty('--font-user', font);
  else root.style.removeProperty('--font-user');
  root.dataset.fontFamily = normalizeFontChoice(o.fontFamily);

  const corners = o.cornerStyle && o.cornerStyle !== 'auto' ? CORNER_PRESETS[o.cornerStyle] : null;
  for (const name of CORNER_TOKEN_NAMES) {
    if (corners?.[name]) root.style.setProperty(name, corners[name]);
    else root.style.removeProperty(name);
  }
  root.dataset.corners = corners ? o.cornerStyle : 'auto';
  root.dataset.selection = o.selectionStyle || 'auto';
  root.dataset.listLayout = o.listLayout || 'auto';
  root.dataset.lineHeight = o.lineHeight || 'normal';

  const css = sanitizeCustomCss(o.customCss);
  let el = document.getElementById(CUSTOM_CSS_STYLE_ID) as HTMLStyleElement | null;
  if (!css.trim()) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('style');
    el.id = CUSTOM_CSS_STYLE_ID;
  }
  // Re-append so user CSS always comes after the app's stylesheets.
  document.head.appendChild(el);
  if (el.textContent !== css) el.textContent = css;
}
