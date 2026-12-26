'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, Send, Settings, Sun, Moon, RefreshCw } from '@/components/ui/icons';
import { useUiStore } from '@/stores';
import { cn } from '@/lib/utils';
import { NotificationCenter } from '@/components/notifications/NotificationCenter';
import { CalendarNotificationBell } from '@/components/notifications/CalendarNotificationBell';
import { useSyncManager } from '@/hooks/useSyncManager';
import { useGeneralSettingsStore, HeaderTheme } from '@/stores/useGeneralSettingsStore';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { TopHeaderSearchBar } from './TopHeaderSearchBar';
import { TopHeaderProfileMenu } from './TopHeaderProfileMenu';

const HEADER_THEME_GRADIENTS: Partial<Record<HeaderTheme, string>> = {
  sunset: 'from-[#782800] via-[#9e3f00] to-[#560020] dark:from-[#4a1800] dark:via-[#5c1c08] dark:to-[#380410]',
  ocean: 'from-[#004d61] via-[#006680] to-[#002f3d] dark:from-[#052833] dark:via-[#0a3847] dark:to-[#041c24]',
  circuit: 'from-[#1f242b] via-[#2a303c] to-[#14171c] dark:from-[#111317] dark:via-[#191c22] dark:to-[#0c0d10]',
  aurora: 'from-[#004d40] via-[#00695c] to-[#00332c] dark:from-[#002e26] dark:via-[#003d33] dark:to-[#00211b]',
};

const HEADER_ON_GRADIENT = { '--header-text': '#ffffff' } as React.CSSProperties;

export function TopHeader() {
  const { toggleTheme, toggleSidebar } = useUiStore();
  const { isDark } = useResolvedTheme();
  const headerTheme = useGeneralSettingsStore((s) => s.headerTheme || 'classic');
  const { isSyncing, isBlocked, formattedCooldown, triggerManualSync } = useSyncManager();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const themeGradient = mounted ? HEADER_THEME_GRADIENTS[headerTheme] : undefined;

  return (
    <header
      data-ui="header"
      style={themeGradient ? HEADER_ON_GRADIENT : undefined}
      suppressHydrationWarning
      className={cn(
        'h-12 text-header-fg flex items-center justify-between px-2.5 md:px-3 shrink-0 select-none shadow-sm z-40 relative transition-colors duration-300',
        themeGradient ? `bg-gradient-to-r ${themeGradient}` : 'bg-[image:var(--header-bg)]'
      )}
    >
      <div
        data-ui="header-dots"
        className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(currentColor_1px,transparent_1px)] [background-size:12px_12px] overflow-hidden"
        aria-hidden="true"
      />

      <div className="flex items-center gap-2 md:gap-3 shrink-0 z-10">
        <button
          onClick={toggleSidebar}
          className="p-1.5 hover:bg-header-fg/15 rounded transition-colors text-header-fg md:hidden cursor-pointer"
          title="Toggle folders"
          aria-label="Toggle folders"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link href="/mail" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
          <div className="w-6 h-6 rounded-md bg-accent flex items-center justify-center shrink-0 shadow-sm border border-white/20">
            <Send className="w-3.5 h-3.5 text-white transform -rotate-12" />
          </div>
          <span data-ui="header-text" className="font-semibold text-sm md:text-base tracking-tight text-header-fg">
            AirSend
          </span>
        </Link>
      </div>

      <TopHeaderSearchBar />

      <div className="flex items-center gap-0.5 md:gap-1 shrink-0 relative">
        <button
          onClick={toggleTheme}
          className="p-1.5 hover:bg-header-fg/15 rounded text-header-fg transition-colors cursor-pointer"
          title={mounted && isDark ? 'Light Theme' : 'Dark Theme'}
          aria-label={mounted && isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
        >
          {mounted && isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Sync Button: 2-minute cooldown block on manual click + auto-sync every 5 minutes */}
        <button
          onClick={triggerManualSync}
          disabled={mounted ? (isBlocked || isSyncing) : false}
          className={cn(
            'p-1.5 rounded text-header-fg transition-all flex items-center gap-1.5 cursor-pointer select-none',
            mounted && isBlocked
              ? 'opacity-65 cursor-not-allowed bg-header-fg/10'
              : 'hover:bg-header-fg/15'
          )}
          title={
            mounted && isBlocked
              ? `Sync cooldown active: blocked for 2 minutes (${formattedCooldown} remaining)`
              : isSyncing
              ? 'Synchronizing mailbox with IMAP server...'
              : 'Check for new mail & sync folder with IMAP server (Auto-syncs every 30 min)'
          }
          aria-label="Sync Mailbox"
        >
          <RefreshCw className={cn('w-4 h-4 shrink-0', mounted && isSyncing && 'animate-spin')} />
          {mounted && isBlocked && (
            <span className="text-[0.625rem] font-mono font-semibold text-header-fg leading-none pr-0.5">
              {formattedCooldown}
            </span>
          )}
        </button>

        <CalendarNotificationBell />
        <NotificationCenter />

        <Link
          href="/settings/accounts"
          className="p-1.5 hover:bg-header-fg/15 rounded text-header-fg transition-colors"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </Link>

        <TopHeaderProfileMenu />
      </div>
    </header>
  );
}
