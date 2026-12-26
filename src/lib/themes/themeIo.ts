import type { ColorThemeId } from './themeCatalog';
import type { DesignStyle, SurfaceEffect } from './stylePresets';
import type { ThemeMode } from './applyTheme';
import type { CornerStyle, FontChoice, LineHeightChoice, ListLayout, SelectionStyle } from './customization';

/** Everything a saved appearance preset restores. */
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

type SnapshotSource = Omit<ExportedThemeConfig, 'schemaVersion' | 'name' | 'mode'>;

/** The current appearance as a preset. */
export function snapshotTheme(settings: SnapshotSource, mode: ThemeMode, name?: string): ExportedThemeConfig {
  return {
    schemaVersion: 1,
    name,
    mode,
    colorTheme: settings.colorTheme,
    designStyle: settings.designStyle,
    surfaceEffect: settings.surfaceEffect,
    accentColor: settings.accentColor,
    headerTheme: settings.headerTheme,
    density: settings.density,
    fontSize: settings.fontSize,
    fontFamily: settings.fontFamily,
    customFontFamily: settings.customFontFamily,
    lineHeight: settings.lineHeight,
    cornerStyle: settings.cornerStyle,
    selectionStyle: settings.selectionStyle,
    listLayout: settings.listLayout,
    sidebarMode: settings.sidebarMode,
    folderBadgeStyle: settings.folderBadgeStyle,
    previewLines: settings.previewLines,
    showAvatars: settings.showAvatars,
    senderProminence: settings.senderProminence,
    dateDisplayFormat: settings.dateDisplayFormat,
    unreadIndicatorStyle: settings.unreadIndicatorStyle,
    smartDarkInvert: settings.smartDarkInvert,
    scheduleLightStart: settings.scheduleLightStart,
    scheduleDarkStart: settings.scheduleDarkStart,
  };
}
