'use client';

import { create } from 'zustand';
import { NotificationActionType } from '@/constants';
import type {
  ColorThemeId,
  DesignStyle,
  SurfaceEffect,
  ExportedThemeConfig,
  FontChoice,
  LineHeightChoice,
  CornerStyle,
  SelectionStyle,
  ListLayout,
} from '@/lib/themes';
import { STARTING_LOOK } from '@/lib/themes/stylePresets';
import { normalizeFontChoice } from '@/lib/themes/customization';

const STORAGE_KEY = 'airsend_general_settings';

export type ReadingPaneLayout = 'right' | 'bottom' | 'fillScreen' | 'popoutOnly';
export type MessageOrder = 'newestOnTop' | 'newestOnBottom';
export type AfterMoveOrDelete = 'openNext' | 'openPrevious' | 'returnToList';
export type QuickActionType = 'move' | 'read' | 'flag' | 'pin' | 'archive' | 'delete';
export type SwipeActionType = 'delete' | 'read' | 'pin' | 'archive' | 'flag' | 'none';
export type NotificationAudience = 'all' | 'direct' | 'vip' | 'high_priority';
export type TimeFormat = '12h' | '24h';
export type DisplayDensity = 'comfortable' | 'compact';
export type PreviewLines = 0 | 1 | 2 | 3;
export type FontSize = 'small' | 'medium' | 'large';
export type FontFamily = FontChoice;
export type HeaderTheme = 'classic' | 'sunset' | 'ocean' | 'circuit' | 'aurora';
export type SidebarMode = 'expanded' | 'compact';
export type FolderBadgeStyle = 'unread' | 'total' | 'hidden';
export type SenderProminence = 'senderFirst' | 'subjectFirst';
export type DateDisplayFormat = 'relative' | 'absolute';
export type CalendarSyncMinutes = 0 | 1 | 5 | 15 | 30;
export type UnreadIndicatorStyle = 'dot' | 'border' | 'bold';

export interface SavedThemePreset {
  id: string;
  name: string;
  createdAt: string;
  config: ExportedThemeConfig;
}

export interface GeneralSettingsState {
  timeZone: string;
  dateFormat: string;
  timeFormat: TimeFormat;
  language: string;
  firstDayOfWeek: 'Sunday' | 'Monday';
  emailSignature: string;
  emailThreading: boolean;
  downloadInlineImages: boolean;
  undoSendDelaySeconds: number;
  emptyDeletedOnLogout: boolean;
  readingPaneLayout: ReadingPaneLayout;
  messageOrder: MessageOrder;
  afterMoveOrDelete: AfterMoveOrDelete;
  showDeletedItems: boolean;
  // Appearance, Style & Theme
  colorTheme: ColorThemeId;
  designStyle: DesignStyle;
  surfaceEffect: SurfaceEffect;
  matchStylePalette: boolean;
  scheduleLightStart: string;
  scheduleDarkStart: string;
  customThemePresets: SavedThemePreset[];
  density: DisplayDensity;
  accentColor: string;
  previewLines: PreviewLines;
  showAvatars: boolean;
  fontSize: FontSize;
  fontFamily: FontFamily;
  customFontFamily: string;
  lineHeight: LineHeightChoice;
  cornerStyle: CornerStyle;
  selectionStyle: SelectionStyle;
  listLayout: ListLayout;
  headerTheme: HeaderTheme;
  sidebarMode: SidebarMode;
  folderBadgeStyle: FolderBadgeStyle;
  senderProminence: SenderProminence;
  dateDisplayFormat: DateDisplayFormat;
  unreadIndicatorStyle: UnreadIndicatorStyle;
  smartDarkInvert: boolean;
  // Customize actions
  quickActions: QuickActionType[];
  swipeRightAction: SwipeActionType;
  swipeLeftAction: SwipeActionType;
  notificationInAppActions?: NotificationActionType[];
  notificationPushActions?: NotificationActionType[];
  // Notification rules
  inAppNotificationsEnabled: boolean;
  inAppNotificationAudience: NotificationAudience;
  inAppMentionsOnly: boolean;
  inAppSoundEnabled: boolean;
  pushNotificationsEnabled: boolean;
  pushNotificationAudience: NotificationAudience;
  pushIncludePreview: boolean;
  badgeCountEnabled: boolean;
  calendarRemindersEnabled: boolean;
  calendarSyncMinutes: CalendarSyncMinutes;
  /** Contacts (CardDAV) sync schedule; same choices as the calendar's. */
  contactsSyncMinutes: CalendarSyncMinutes;
  /** Addresses for the 'vip' audience and for letting VIPs through quiet hours. */
  vipSenders: string[];
  quietHoursEnabled: boolean;
  /** 'HH:mm'; an end before the start means the window runs past midnight. */
  quietHoursStart: string;
  quietHoursEnd: string;
  /** Days the window starts on, 0 = Sunday … 6 = Saturday. */
  quietHoursDays: number[];
  quietHoursAllowVip: boolean;
  // Offline settings
  allowOfflineAccess: boolean;
  offlineAccount: string;
  offlineFoldersToSave: string;
  offlineDaysToSave: number;
  offlineIncludeAttachments: boolean;
  offlineBackgroundSync: boolean;
  // Accessibility settings
  reduceMotion: boolean;
  highContrast: boolean;
  keyboardShortcuts: boolean;
  // Privacy & Data
  connectedServices: boolean;
  // Search settings
  searchScope: 'all_folders' | 'current_folder';
  includeDeletedInSearch: boolean;
  saveSearchHistory: boolean;
  // Startup settings
  startupFolder: 'inbox' | 'last_opened' | 'calendar';
  restorePreviousWindows: boolean;
  updateSettings: (partial: Partial<Omit<GeneralSettingsState, 'updateSettings' | 'resetAppearance'>>) => void;
  resetAppearance: () => void;
}

export const DEFAULT_APPEARANCE_SETTINGS = {
  colorTheme: STARTING_LOOK.colorTheme as ColorThemeId,
  designStyle: STARTING_LOOK.designStyle as DesignStyle,
  surfaceEffect: STARTING_LOOK.surfaceEffect as SurfaceEffect,
  matchStylePalette: true,
  scheduleLightStart: '07:00',
  scheduleDarkStart: '19:00',
  density: 'comfortable' as DisplayDensity,
  accentColor: STARTING_LOOK.accentColor as string,
  previewLines: 1 as PreviewLines,
  showAvatars: true,
  fontSize: 'medium' as FontSize,
  fontFamily: 'auto' as FontFamily,
  customFontFamily: '',
  lineHeight: 'normal' as LineHeightChoice,
  cornerStyle: 'auto' as CornerStyle,
  selectionStyle: 'auto' as SelectionStyle,
  listLayout: 'auto' as ListLayout,
  headerTheme: 'classic' as HeaderTheme,
  sidebarMode: 'expanded' as SidebarMode,
  folderBadgeStyle: 'unread' as FolderBadgeStyle,
  senderProminence: 'senderFirst' as SenderProminence,
  dateDisplayFormat: 'relative' as DateDisplayFormat,
  unreadIndicatorStyle: 'dot' as UnreadIndicatorStyle,
  smartDarkInvert: true,
};

const DEFAULT_SETTINGS = {
  /** IANA zone for displayed dates, or 'auto' for the browser's zone. */
  timeZone: 'auto',
  dateFormat: 'M/d/yyyy',
  timeFormat: '12h' as TimeFormat,
  language: 'English (United States)',
  firstDayOfWeek: 'Sunday' as const,
  emailSignature: '',
  emailThreading: true,
  downloadInlineImages: true,
  undoSendDelaySeconds: 5,
  emptyDeletedOnLogout: false,
  readingPaneLayout: 'right' as ReadingPaneLayout,
  messageOrder: 'newestOnBottom' as MessageOrder,
  afterMoveOrDelete: 'openNext' as AfterMoveOrDelete,
  showDeletedItems: true,
  ...DEFAULT_APPEARANCE_SETTINGS,
  customThemePresets: [] as SavedThemePreset[],
  quickActions: ['flag', 'pin', 'delete'] as QuickActionType[],
  swipeRightAction: 'read' as SwipeActionType,
  swipeLeftAction: 'delete' as SwipeActionType,
  notificationInAppActions: ['open', 'read'] as NotificationActionType[],
  notificationPushActions: ['open', 'read'] as NotificationActionType[],
  inAppNotificationsEnabled: true,
  inAppNotificationAudience: 'all' as NotificationAudience,
  inAppMentionsOnly: false,
  inAppSoundEnabled: true,
  pushNotificationsEnabled: true,
  pushNotificationAudience: 'direct' as NotificationAudience,
  pushIncludePreview: true,
  badgeCountEnabled: true,
  calendarRemindersEnabled: true,
  calendarSyncMinutes: 5 as CalendarSyncMinutes,
  contactsSyncMinutes: 5 as CalendarSyncMinutes,
  vipSenders: [] as string[],
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  quietHoursDays: [0, 1, 2, 3, 4, 5, 6] as number[],
  quietHoursAllowVip: true,
  allowOfflineAccess: true,
  offlineAccount: '',
  offlineFoldersToSave: 'default_and_favorites',
  offlineDaysToSave: 30,
  offlineIncludeAttachments: true,
  offlineBackgroundSync: true,
  reduceMotion: false,
  highContrast: false,
  keyboardShortcuts: true,
  connectedServices: true,
  searchScope: 'all_folders' as const,
  includeDeletedInSearch: false,
  saveSearchHistory: true,
  startupFolder: 'inbox' as const,
  restorePreviousWindows: true,
};

export const defaultGeneralSettings = () => DEFAULT_SETTINGS;

function loadSettings() {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultGeneralSettings();
    const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    merged.fontFamily = normalizeFontChoice(merged.fontFamily);
    delete (merged as { customCss?: unknown }).customCss;
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function persistSettings(state: GeneralSettingsState) {
  if (typeof window === 'undefined') return;
  try {
    const toSave = Object.fromEntries(
      Object.entries(state).filter(([key]) => key !== 'updateSettings' && key !== 'resetAppearance')
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export const useGeneralSettingsStore = create<GeneralSettingsState>((set) => ({
  ...loadSettings(),

  updateSettings: (partial) => {
    set((state) => {
      const next = { ...state, ...partial };
      persistSettings(next);
      return next;
    });
  },

  resetAppearance: () => {
    set((state) => {
      const next = { ...state, ...DEFAULT_APPEARANCE_SETTINGS };
      persistSettings(next);
      return next;
    });
  },
}));
