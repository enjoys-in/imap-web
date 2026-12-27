import type { ColorThemeId } from './themeCatalog';

export type DesignStyle = 'vivid' | 'default' | 'windows' | 'apple' | 'google' | 'outlook' | 'proton';
export type SurfaceEffect = 'solid' | 'mica' | 'glass';
export type StyleHeaderTheme = 'classic' | 'sunset' | 'ocean' | 'circuit' | 'aurora';

export interface DesignStylePreset {
  id: DesignStyle;
  label: string;
  subtitle: string;
  badge: string;
  accentHex: string;
  recommendedDarkTheme: ColorThemeId;
  recommendedLightTheme: ColorThemeId;
  recommendedHeaderTheme: StyleHeaderTheme;
  recommendedSurface: SurfaceEffect;
  highlights: readonly string[];
  preview: {
    headerBg: string;
    headerDarkText?: boolean;
    railBg: string;
    canvasBg: string;
    panelBg: string;
    accent: string;
    cardRadius: string;
    buttonRadius: string;
    searchRadius: string;
    activeStyle: 'pill' | 'bar' | 'stripe' | 'soft';
  };
}

export const DESIGN_STYLE_PRESETS: readonly DesignStylePreset[] = [
  {
    id: 'vivid',
    label: 'Vivid',
    subtitle: 'Google Sans · colourful folders',
    badge: 'Recommended',
    accentHex: '#0969da',
    recommendedDarkTheme: 'vivid-dark',
    recommendedLightTheme: 'vivid-light',
    recommendedHeaderTheme: 'classic',
    recommendedSurface: 'solid',
    highlights: ['Google Sans everywhere', 'Coloured folder icons', 'Soft tags & count pills'],
    preview: {
      headerBg: '#e4e4e2',
      headerDarkText: true,
      railBg: '#ffffff',
      canvasBg: '#ffffff',
      panelBg: '#e8e8e8',
      accent: '#0969da',
      cardRadius: '10px',
      buttonRadius: '8px',
      searchRadius: '8px',
      activeStyle: 'soft',
    },
  },
  {
    id: 'default',
    label: 'Default',
    subtitle: 'Original AirSend workspace',
    badge: 'Classic',
    accentHex: '#0078d4',
    recommendedDarkTheme: 'default-dark',
    recommendedLightTheme: 'default-light',
    recommendedHeaderTheme: 'classic',
    recommendedSurface: 'solid',
    highlights: ['Balanced 6–8px corners', 'Navy gradient header', 'Crisp neutral panels'],
    preview: {
      headerBg: 'linear-gradient(90deg, #004578, #005a9e)',
      railBg: '#181818',
      canvasBg: '#1f1f1f',
      panelBg: '#262626',
      accent: '#0078d4',
      cardRadius: '6px',
      buttonRadius: '4px',
      searchRadius: '4px',
      activeStyle: 'bar',
    },
  },
  {
    id: 'windows',
    label: 'Windows',
    subtitle: 'Windows 11 · Fluent 2',
    badge: 'Mica',
    accentHex: '#0078d4',
    recommendedDarkTheme: 'fluent-dark',
    recommendedLightTheme: 'fluent-light',
    recommendedHeaderTheme: 'classic',
    recommendedSurface: 'mica',
    highlights: ['Mica translucency', 'Left accent pill bar', '8px Fluent rounding'],
    preview: {
      headerBg: 'linear-gradient(90deg, #1b212b, #232a36)',
      railBg: '#1b1d22',
      canvasBg: '#202020',
      panelBg: '#2c2c2e',
      accent: '#4cc2ff',
      cardRadius: '8px',
      buttonRadius: '6px',
      searchRadius: '6px',
      activeStyle: 'pill',
    },
  },
  {
    id: 'apple',
    label: 'Apple',
    subtitle: 'macOS Mail · Vibrancy',
    badge: 'Frosted',
    accentHex: '#007aff',
    recommendedDarkTheme: 'apple-dark',
    recommendedLightTheme: 'apple-light',
    recommendedHeaderTheme: 'circuit',
    recommendedSurface: 'glass',
    highlights: ['Minimal frosted header', 'Soft 12px floating cards', 'Vibrant pill selection'],
    preview: {
      headerBg: 'linear-gradient(90deg, #ececef, #e6e6ea)',
      headerDarkText: true,
      railBg: '#e9e9ed',
      canvasBg: '#ffffff',
      panelBg: '#f4f4f6',
      accent: '#007aff',
      cardRadius: '10px',
      buttonRadius: '9999px',
      searchRadius: '9999px',
      activeStyle: 'soft',
    },
  },
  {
    id: 'google',
    label: 'Google',
    subtitle: 'Gmail · Material You',
    badge: 'Tonal',
    accentHex: '#0b57d0',
    recommendedDarkTheme: 'google-dark',
    recommendedLightTheme: 'google-light',
    recommendedHeaderTheme: 'ocean',
    recommendedSurface: 'solid',
    highlights: ['Full-pill nav & search', 'Floating compose pill', 'Soft tonal surfaces'],
    preview: {
      headerBg: 'linear-gradient(90deg, #f6f8fc, #eef3fa)',
      headerDarkText: true,
      railBg: '#f6f8fc',
      canvasBg: '#ffffff',
      panelBg: '#eaf1fb',
      accent: '#0b57d0',
      cardRadius: '12px',
      buttonRadius: '10px',
      searchRadius: '9999px',
      activeStyle: 'soft',
    },
  },
  {
    id: 'outlook',
    label: 'Outlook',
    subtitle: 'Microsoft 365 · Dense',
    badge: 'Classic',
    accentHex: '#0f6cbd',
    recommendedDarkTheme: 'outlook-dark',
    recommendedLightTheme: 'outlook-light',
    recommendedHeaderTheme: 'classic',
    recommendedSurface: 'solid',
    highlights: ['Sharp 2–4px geometry', 'Solid M365 blue header', '3px row active stripe'],
    preview: {
      headerBg: 'linear-gradient(90deg, #0f4c8c, #0f6cbd)',
      railBg: '#141414',
      canvasBg: '#1f1f1f',
      panelBg: '#272727',
      accent: '#0f6cbd',
      cardRadius: '2px',
      buttonRadius: '2px',
      searchRadius: '3px',
      activeStyle: 'stripe',
    },
  },
  {
    id: 'proton',
    label: 'Proton',
    subtitle: 'Proton Mail · Minimal',
    badge: 'Violet',
    accentHex: '#6d4aff',
    recommendedDarkTheme: 'proton-dark',
    recommendedLightTheme: 'proton-light',
    recommendedHeaderTheme: 'circuit',
    recommendedSurface: 'solid',
    highlights: ['Calm indigo palette', 'Spacious rounded cards', 'Signature purple accent'],
    preview: {
      headerBg: 'linear-gradient(90deg, #16141c, #211b36)',
      railBg: '#16141c',
      canvasBg: '#191927',
      panelBg: '#252336',
      accent: '#6d4aff',
      cardRadius: '10px',
      buttonRadius: '8px',
      searchRadius: '8px',
      activeStyle: 'soft',
    },
  },
];

const STYLE_MAP = new Map<DesignStyle, DesignStylePreset>(
  DESIGN_STYLE_PRESETS.map((s) => [s.id, s])
);

export function getDesignStylePreset(id?: string): DesignStylePreset {
  if (id && STYLE_MAP.has(id as DesignStyle)) {
    return STYLE_MAP.get(id as DesignStyle)!;
  }
  return DESIGN_STYLE_PRESETS[0];
}

/** The look new accounts start with. Kept here so the pre-paint script and the settings store agree. */
export const STARTING_LOOK = {
  designStyle: 'vivid',
  surfaceEffect: 'solid',
  colorTheme: 'vivid-dark',
  accentColor: '#0969da',
} as const satisfies { designStyle: DesignStyle; surfaceEffect: SurfaceEffect; colorTheme: ColorThemeId; accentColor: string };
