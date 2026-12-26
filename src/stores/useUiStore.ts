'use client';

import { create } from 'zustand';
import { ThemeMode, resolveIsDarkMode } from '@/lib/themes/applyTheme';

export type NavSection = 'mail' | 'calendar' | 'people' | 'todo' | 'notes' | 'settings';
export type { ThemeMode };

interface UiState {
  activeSection: NavSection;
  isSidebarOpen: boolean;
  theme: ThemeMode;
  setActiveSection: (section: NavSection) => void;
  toggleSidebar: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

function readSchedule(): { light: string; dark: string } {
  if (typeof window === 'undefined') return { light: '07:00', dark: '19:00' };
  try {
    const raw = localStorage.getItem('airsend_general_settings');
    if (!raw) return { light: '07:00', dark: '19:00' };
    const parsed = JSON.parse(raw);
    return {
      light: parsed.scheduleLightStart || '07:00',
      dark: parsed.scheduleDarkStart || '19:00',
    };
  } catch {
    return { light: '07:00', dark: '19:00' };
  }
}

function getInitialTheme(): ThemeMode {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('airsend_theme') as ThemeMode | null;
    if (saved === 'dark' || saved === 'light' || saved === 'system' || saved === 'scheduled') {
      return saved;
    }
    if (document.documentElement.classList.contains('dark')) return 'dark';
  }
  return 'dark';
}

function persistAndToggleClass(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const sched = readSchedule();
  const isDark = resolveIsDarkMode(theme, sched.light, sched.dark);
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  try {
    localStorage.setItem('airsend_theme', theme);
  } catch {
    // Ignore storage errors in restricted iframes or privacy mode
  }
}

export const useUiStore = create<UiState>((set) => ({
  activeSection: 'mail',
  isSidebarOpen: false,
  theme: getInitialTheme(),
  setActiveSection: (section) => set({ activeSection: section }),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  setTheme: (theme) => {
    persistAndToggleClass(theme);
    set({ theme });
  },
  toggleTheme: () => {
    set((s) => {
      const sched = readSchedule();
      const isCurrentlyDark = resolveIsDarkMode(s.theme, sched.light, sched.dark);
      const nextTheme: ThemeMode = isCurrentlyDark ? 'light' : 'dark';
      persistAndToggleClass(nextTheme);
      return { theme: nextTheme };
    });
  },
}));
