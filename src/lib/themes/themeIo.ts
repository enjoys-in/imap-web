import { ColorThemeId, THEME_PRESETS, isValidHexColor } from './themeCatalog';
import { DESIGN_STYLE_PRESETS, DesignStyle, SurfaceEffect } from './stylePresets';
import type { ThemeMode } from './applyTheme';
import {
  type CornerStyle,
  type FontChoice,
  type LineHeightChoice,
  type ListLayout,
  type SelectionStyle,
  FONT_OPTIONS,
  normalizeFontChoice,
  sanitizeCustomCss,
  sanitizeFontFamily,
} from './customization';

export interface ExportedThemeConfig {
  schemaVersion: 1;
  name?: string;
  mode: ThemeMode;
  colorTheme: ColorThemeId;
  designStyle: DesignStyle;
  surfaceEffect: SurfaceEffect;
  accentColor: string;
  headerTheme: 'classic' | 'sunset' | 'ocean' | 'circuit' | 'aurora';
  density: 'comfortable' | 'compact';
  fontSize: 'small' | 'medium' | 'large';
  fontFamily: FontChoice;
  customFontFamily?: string;
  lineHeight?: LineHeightChoice;
  cornerStyle?: CornerStyle;
  selectionStyle?: SelectionStyle;
  listLayout?: ListLayout;
  /** Only applied on import when the user opts in. */
  customCss?: string;
  sidebarMode: 'expanded' | 'compact';
  folderBadgeStyle: 'unread' | 'total' | 'hidden';
  previewLines: 0 | 1 | 2 | 3;
  showAvatars: boolean;
  senderProminence: 'senderFirst' | 'subjectFirst';
  dateDisplayFormat: 'relative' | 'absolute';
  unreadIndicatorStyle: 'dot' | 'border' | 'bold';
  smartDarkInvert: boolean;
  scheduleLightStart: string;
  scheduleDarkStart: string;
}

const VALID_MODES = new Set(['light', 'dark', 'system', 'scheduled']);
const VALID_THEMES = new Set(THEME_PRESETS.map((t) => t.id));
const VALID_STYLES = new Set(DESIGN_STYLE_PRESETS.map((s) => s.id));
const VALID_SURFACES = new Set(['solid', 'mica', 'glass']);
const VALID_HEADERS = new Set(['classic', 'sunset', 'ocean', 'circuit', 'aurora']);
const VALID_FONTS = new Set<string>([...FONT_OPTIONS.map((o) => o.value), 'system']);
const VALID_LINE_HEIGHTS = new Set(['tight', 'normal', 'relaxed']);
const VALID_CORNERS = new Set(['auto', 'sharp', 'standard', 'rounded', 'pill']);
const VALID_SELECTIONS = new Set(['auto', 'filled', 'soft', 'stripe', 'outline']);
const VALID_LIST_LAYOUTS = new Set(['auto', 'flat', 'cards']);

export function downloadThemeJson(config: ExportedThemeConfig, filename = 'airsend-theme.json') {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function validateImportedTheme(raw: unknown): Partial<ExportedThemeConfig> | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const out: Partial<ExportedThemeConfig> = {};

  if (typeof data.mode === 'string' && VALID_MODES.has(data.mode)) out.mode = data.mode as ThemeMode;
  if (typeof data.colorTheme === 'string' && VALID_THEMES.has(data.colorTheme as ColorThemeId)) out.colorTheme = data.colorTheme as ColorThemeId;
  if (typeof data.designStyle === 'string' && VALID_STYLES.has(data.designStyle as DesignStyle)) out.designStyle = data.designStyle as DesignStyle;
  if (typeof data.surfaceEffect === 'string' && VALID_SURFACES.has(data.surfaceEffect)) out.surfaceEffect = data.surfaceEffect as SurfaceEffect;
  if (typeof data.accentColor === 'string' && isValidHexColor(data.accentColor)) out.accentColor = data.accentColor.trim();
  if (typeof data.headerTheme === 'string' && VALID_HEADERS.has(data.headerTheme)) out.headerTheme = data.headerTheme as ExportedThemeConfig['headerTheme'];
  if (data.density === 'comfortable' || data.density === 'compact') out.density = data.density;
  if (data.fontSize === 'small' || data.fontSize === 'medium' || data.fontSize === 'large') out.fontSize = data.fontSize;
  if (typeof data.fontFamily === 'string' && VALID_FONTS.has(data.fontFamily)) out.fontFamily = normalizeFontChoice(data.fontFamily);
  if (typeof data.customFontFamily === 'string') out.customFontFamily = sanitizeFontFamily(data.customFontFamily);
  if (typeof data.lineHeight === 'string' && VALID_LINE_HEIGHTS.has(data.lineHeight)) out.lineHeight = data.lineHeight as LineHeightChoice;
  if (typeof data.cornerStyle === 'string' && VALID_CORNERS.has(data.cornerStyle)) out.cornerStyle = data.cornerStyle as CornerStyle;
  if (typeof data.selectionStyle === 'string' && VALID_SELECTIONS.has(data.selectionStyle)) out.selectionStyle = data.selectionStyle as SelectionStyle;
  if (typeof data.listLayout === 'string' && VALID_LIST_LAYOUTS.has(data.listLayout)) out.listLayout = data.listLayout as ListLayout;
  if (typeof data.customCss === 'string' && data.customCss.trim()) out.customCss = sanitizeCustomCss(data.customCss);
  if (data.sidebarMode === 'expanded' || data.sidebarMode === 'compact') out.sidebarMode = data.sidebarMode;
  if (data.folderBadgeStyle === 'unread' || data.folderBadgeStyle === 'total' || data.folderBadgeStyle === 'hidden') out.folderBadgeStyle = data.folderBadgeStyle;
  if (data.previewLines === 0 || data.previewLines === 1 || data.previewLines === 2 || data.previewLines === 3) out.previewLines = data.previewLines;
  if (typeof data.showAvatars === 'boolean') out.showAvatars = data.showAvatars;
  if (data.senderProminence === 'senderFirst' || data.senderProminence === 'subjectFirst') out.senderProminence = data.senderProminence;
  if (data.dateDisplayFormat === 'relative' || data.dateDisplayFormat === 'absolute') out.dateDisplayFormat = data.dateDisplayFormat;
  if (data.unreadIndicatorStyle === 'dot' || data.unreadIndicatorStyle === 'border' || data.unreadIndicatorStyle === 'bold') out.unreadIndicatorStyle = data.unreadIndicatorStyle;
  if (typeof data.smartDarkInvert === 'boolean') out.smartDarkInvert = data.smartDarkInvert;
  if (typeof data.scheduleLightStart === 'string' && /^\d{2}:\d{2}$/.test(data.scheduleLightStart)) out.scheduleLightStart = data.scheduleLightStart;
  if (typeof data.scheduleDarkStart === 'string' && /^\d{2}:\d{2}$/.test(data.scheduleDarkStart)) out.scheduleDarkStart = data.scheduleDarkStart;

  return Object.keys(out).length > 0 ? out : null;
}
