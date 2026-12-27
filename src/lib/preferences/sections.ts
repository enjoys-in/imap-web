import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import { useAiSettingsStore } from '@/stores/useAiSettingsStore';
import { DEFAULT_TEMPLATES, useEmailTemplatesStore, type EmailTemplate } from '@/stores/useEmailTemplatesStore';
import { useFavoriteFoldersStore } from '@/stores/useFavoriteFoldersStore';
import { defaultGeneralSettings, useGeneralSettingsStore, type GeneralSettingsState } from '@/stores/useGeneralSettingsStore';
import { DEFAULT_SMART_FOLDERS, useInboxWorkflowStore, type SavedSearchFolder } from '@/stores/useInboxWorkflowStore';
import { mailMetaPreferences, useMailMetaStore } from '@/stores/useMailMetaStore';
import { useSecurityStore } from '@/stores/useSecurityStore';
import { useShortcutStore } from '@/stores/useShortcutStore';
import { useUiStore, type ThemeMode } from '@/stores/useUiStore';
import { isJsonObject, toJsonObject, type JsonObject, type JsonValue } from './mergePatch';

export interface PreferenceSection {
  name: string;
  read: () => JsonObject;
  write: (data: JsonObject) => void;
  subscribe: (onChange: () => void) => () => void;
}

const THEME_MODES: readonly ThemeMode[] = ['dark', 'light', 'system', 'scheduled'];

const strings = (value: JsonValue | undefined): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];

const recordsWithId = <T extends { id: string }>(value: JsonValue | undefined): T[] =>
  Array.isArray(value)
    ? (value.filter((entry) => isJsonObject(entry) && typeof entry.id === 'string') as unknown as T[])
    : [];

const isSameKind = (a: unknown, b: unknown): boolean => typeof a === typeof b && Array.isArray(a) === Array.isArray(b);

function readGeneral(): JsonObject {
  const state = useGeneralSettingsStore.getState();
  const keys = Object.keys(defaultGeneralSettings()) as (keyof GeneralSettingsState)[];
  return toJsonObject(Object.fromEntries(keys.map((key) => [key, state[key]])));
}

function writeGeneral(data: JsonObject): void {
  const defaults = defaultGeneralSettings();
  const known = Object.entries(defaults).map(([key, fallback]) => [key, isSameKind(data[key], fallback) ? data[key] : fallback]);
  useGeneralSettingsStore.getState().updateSettings(Object.fromEntries(known) as Partial<GeneralSettingsState>);
}

const accountSection = (accountId: string): PreferenceSection => ({
  name: 'account',
  read: () => {
    const settings: Partial<ReturnType<typeof readAccount>> = { ...readAccount(accountId) };
    delete settings.accountId;
    return toJsonObject(settings);
  },
  write: (data) => useAccountSettingsStore.getState().saveFullSettings(accountId, data),
  subscribe: (onChange) => useAccountSettingsStore.subscribe(onChange),
});

const readAccount = (accountId: string) => useAccountSettingsStore.getState().getSettings(accountId);

const SHARED_SECTIONS: readonly PreferenceSection[] = [
  {
    name: 'general',
    read: readGeneral,
    write: writeGeneral,
    subscribe: (onChange) => useGeneralSettingsStore.subscribe(onChange),
  },
  {
    name: 'ui',
    read: () => ({ theme: useUiStore.getState().theme }),
    write: ({ theme }) => useUiStore.getState().setTheme(THEME_MODES.find((mode) => mode === theme) ?? 'dark'),
    subscribe: (onChange) => useUiStore.subscribe(onChange),
  },
  {
    name: 'mail',
    read: () => toJsonObject(mailMetaPreferences(useMailMetaStore.getState())),
    write: (data) => useMailMetaStore.getState().replacePreferences(data),
    subscribe: (onChange) => useMailMetaStore.subscribe(onChange),
  },
  {
    name: 'inbox',
    read: () => toJsonObject({ savedSearches: useInboxWorkflowStore.getState().savedSearches }),
    write: ({ savedSearches }) =>
      useInboxWorkflowStore
        .getState()
        .replaceSavedSearches(savedSearches === undefined ? DEFAULT_SMART_FOLDERS : recordsWithId<SavedSearchFolder>(savedSearches)),
    subscribe: (onChange) => useInboxWorkflowStore.subscribe(onChange),
  },
  {
    name: 'security',
    read: () => {
      const { trustedImageSenders, blockTrackingPixels } = useSecurityStore.getState();
      return toJsonObject({ trustedImageSenders, blockTrackingPixels });
    },
    write: (data) =>
      useSecurityStore.getState().replacePreferences({
        trustedImageSenders: strings(data.trustedImageSenders),
        blockTrackingPixels: data.blockTrackingPixels !== false,
      }),
    subscribe: (onChange) => useSecurityStore.subscribe(onChange),
  },
  {
    name: 'templates',
    read: () => toJsonObject({ templates: useEmailTemplatesStore.getState().templates }),
    write: ({ templates }) =>
      useEmailTemplatesStore.setState({
        templates: templates === undefined ? DEFAULT_TEMPLATES : recordsWithId<EmailTemplate>(templates),
      }),
    subscribe: (onChange) => useEmailTemplatesStore.subscribe(onChange),
  },
  {
    name: 'folders',
    read: () => toJsonObject({ favoriteIds: useFavoriteFoldersStore.getState().favoriteIds }),
    write: ({ favoriteIds }) => useFavoriteFoldersStore.getState().replaceAll(strings(favoriteIds)),
    subscribe: (onChange) => useFavoriteFoldersStore.subscribe(onChange),
  },
  {
    name: 'shortcuts',
    read: () => {
      const { preset, overrides } = useShortcutStore.getState();
      return toJsonObject({ preset, overrides });
    },
    write: (data) => useShortcutStore.getState().replaceAll(data),
    subscribe: (onChange) => useShortcutStore.subscribe(onChange),
  },
  {
    name: 'ai',
    read: () => {
      const { enabled, baseUrl, model } = useAiSettingsStore.getState();
      return toJsonObject({ enabled, baseUrl, model });
    },
    write: ({ enabled, baseUrl, model }) =>
      useAiSettingsStore.getState().update({
        enabled: enabled === true,
        ...(typeof baseUrl === 'string' && baseUrl ? { baseUrl } : {}),
        ...(typeof model === 'string' && model ? { model } : {}),
      }),
    subscribe: (onChange) => useAiSettingsStore.subscribe(onChange),
  },
];

export const preferenceSections = (accountId: string): PreferenceSection[] => [
  ...SHARED_SECTIONS,
  accountSection(accountId),
];
