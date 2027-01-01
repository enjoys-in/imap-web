'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { TopHeader } from '@/components/layout/TopHeader';
import { LeftNavigationRail } from '@/components/layout/LeftNavigationRail';
import { BottomNavigationRail } from '@/components/layout/BottomNavigationRail';
import { ComposeModal } from '@/components/compose/ComposeModal';
import { UndoSendToast } from '@/components/compose/UndoSendToast';
import { CommandPaletteModal } from '@/components/palette/CommandPaletteModal';
import { KeyboardShortcutsModal } from '@/components/shortcuts/KeyboardShortcutsModal';
import { useGlobalKeyboardShortcuts } from '@/hooks/useGlobalKeyboardShortcuts';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { AnnouncementBanner } from '@/components/layout/AnnouncementBanner';
import { ToastContainer } from '@/components/notifications/ToastContainer';
import { GlobalAlertDialog } from '@/components/ui/AlertDialog';
import { LiveEmailSyncBridge } from '@/components/layout/LiveEmailSyncBridge';
import { AppBadgeBridge } from '@/components/layout/AppBadgeBridge';
import { CalendarSyncBridge } from '@/components/layout/CalendarSyncBridge';
import { OfflineSyncBridge } from '@/components/layout/OfflineSyncBridge';
import { ThemeSyncBridge } from '@/components/layout/ThemeSyncBridge';
import { StartupBridge } from '@/components/layout/StartupBridge';
import { ProtocolShareBridge } from '@/components/layout/ProtocolShareBridge';
import { QueueDispatcherBridge } from '@/hooks/useQueueDispatcher';
import { MailQueuesModal } from '@/components/mail/MailQueuesModal';
import { QuickEventHost } from '@/components/calendar/QuickEventHost';
import { MailToolsHost } from '@/components/mail/tools/MailToolsHost';
import { MailActionController } from '@/components/mail/MailActionController';
import { SupportChat } from '@/components/support/SupportChat';
import { ROUTES, isLoginPath } from '@/constants';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = isLoginPath(pathname);
  const { isHelpOpen, setIsHelpOpen } = useGlobalKeyboardShortcuts();

  if (isLoginPage) {
    return (
      <main className="flex-1 flex overflow-hidden relative w-full h-full bg-neutral-50 dark:bg-canvas">
        <ThemeSyncBridge />
        {children}
        <ToastContainer />
        <GlobalAlertDialog />
      </main>
    );
  }

  return (
    <>
      <ThemeSyncBridge />
      <QueueDispatcherBridge />
      <ProtocolShareBridge />
      <MailActionController />
      <LiveEmailSyncBridge />
      <AppBadgeBridge />
      <OfflineSyncBridge />
      <CalendarSyncBridge />
      <StartupBridge />
      <AnnouncementBanner />
      <TopHeader />
      <OfflineBanner />
      <div className="flex-1 flex overflow-hidden">
        <LeftNavigationRail />
        <main className="flex-1 flex overflow-hidden relative">
          <div key={pathname.split('/')[1]} className="animate-page flex-1 flex min-w-0 overflow-hidden">{children}</div>
        </main>
      </div>
      <BottomNavigationRail />
      <ComposeModal />
      <UndoSendToast />
      <CommandPaletteModal />
      <MailQueuesModal />
      <MailToolsHost />
      <QuickEventHost />
      <KeyboardShortcutsModal open={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
      <SupportChat />
      <ToastContainer />
      <GlobalAlertDialog />
    </>
  );
}
