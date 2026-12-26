import { ColorThemeId, THEME_PRESETS, isValidHexColor } from './themeCatalog';
import { DESIGN_STYLE_PRESETS, DesignStyle, SurfaceEffect } from './stylePresets';
import type { ThemeMode } from './applyTheme';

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
  fontFamily: 'system' | 'serif' | 'mono';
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
  if (data.fontFamily === 'system' || data.fontFamily === 'serif' || data.fontFamily === 'mono') out.fontFamily = data.fontFamily;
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
