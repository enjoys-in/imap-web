'use client';

import React from 'react';
import { SettingsPage } from '@/components/settings/ui';
import { QuickActionsSection } from './QuickActionsSection';
import { SwipeActionsSection } from './SwipeActionsSection';
import { NotificationButtonsSection } from './NotificationButtonsSection';

/** Settings → Mail → Customize actions. Every change applies immediately. */
export function CustomizeActionsSettingsView() {
  return (
    <SettingsPage
      title="Customize actions"
      description="Choose the hover buttons on messages, touch swipe gestures, and the buttons on new-mail notifications. Changes apply right away."
    >
      <QuickActionsSection />
      <SwipeActionsSection />
      <NotificationButtonsSection channel="inApp" />
      <NotificationButtonsSection channel="push" />
    </SettingsPage>
  );
}
