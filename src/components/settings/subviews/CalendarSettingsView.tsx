'use client';

import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { APP_EVENTS, dispatchAppEvent } from '@/constants';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useCalendarSyncStore } from '@/stores/useCalendarSyncStore';
import { useAccounts } from '@/hooks/useEmailsQuery';
import { getSignedInEmail, type UserCalendar } from '@/lib/api/handlers/calendar';
import { CalendarSmtpModal } from '@/components/calendar/CalendarSmtpModal';
import { SettingsPage } from '@/components/settings/ui';
import { CalendarAccountSelector } from './calendar/CalendarAccountSelector';
import { AddMeToCalendarSection } from './calendar/AddMeToCalendarSection';
import { CalendarListCard } from './calendar/CalendarListCard';
import { CalendarFeatureSettingsCard } from './calendar/CalendarFeatureSettingsCard';
import { MailDeliveryCard } from './calendar/MailDeliveryCard';
import { WeekStartCard } from './calendar/WeekStartCard';
import { CalendarSubscriptionsCard } from './calendar/CalendarSubscriptionsCard';
import { DavConnectionCard } from './calendar/DavConnectionCard';
import { AppPasswordsCard } from './calendar/AppPasswordsCard';

const sameEmail = (a?: string, b?: string) => Boolean(a && b && a.toLowerCase().trim() === b.toLowerCase().trim());

export function CalendarSettingsView() {
  const { data: accounts = [] } = useAccounts();
  const queryClient = useQueryClient();
  const load = useCalendarsStore((s) => s.load);
  const calendars = useCalendarsStore((s) => s.calendars);
  const isUserNotFound = useCalendarsStore((s) => s.isUserNotFound);
  const status = useCalendarsStore((s) => s.status);
  const error = useCalendarsStore((s) => s.error);
  const isCalendarAddedForAccount = useCalendarsStore((s) => s.isCalendarAddedForAccount);
  const onboard = useCalendarsStore((s) => s.onboard);

  const syncingId = useCalendarSyncStore((s) => s.syncingId);
  const [selectedEmail, setSelectedEmail] = useState('');
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [smtpModalCal, setSmtpModalCal] = useState<UserCalendar | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const activeEmail = selectedEmail || accounts[0]?.email || '';
  const activeAccount = accounts.find((a) => sameEmail(a.email, activeEmail));
  const isConnected = isCalendarAddedForAccount(activeEmail);
  const accountCalendar =
    calendars.find((c) => !c.ownerEmail || sameEmail(c.ownerEmail, activeEmail)) ??
    (isConnected ? calendars[0] ?? null : null);
  // CalDev settings (app passwords, subscriptions) belong to the signed-in account only.
  const isSignedInAccount = sameEmail(getSignedInEmail(), activeEmail);

  // The calendar service only onboards the account in the session token.
  const handleOnboard = async () => {
    const target = getSignedInEmail() || activeEmail;
    if (!target) return;
    setOnboardingLoading(true);
    try {
      await onboard(target, sameEmail(target, activeEmail) ? activeAccount?.displayName : undefined);
    } finally {
      setOnboardingLoading(false);
    }
  };

  return (
    <SettingsPage title="Calendar" description="Your calendar, invitation delivery, subscriptions and connected apps.">
      <CalendarAccountSelector
        accounts={accounts}
        selectedEmail={activeEmail}
        onSelectEmail={setSelectedEmail}
        isConnected={isConnected}
      />
      <AddMeToCalendarSection email={activeEmail} displayName={activeAccount?.displayName} isConnected={isConnected} />
      <CalendarListCard
        calendars={calendars}
        selectedEmail={activeEmail}
        status={status}
        error={error}
        isUserNotFound={isUserNotFound}
        isSyncing={syncingId !== null}
        onSync={() => dispatchAppEvent(APP_EVENTS.CALENDAR_SYNC)}
        onOnboard={() => void handleOnboard()}
        onboardingLoading={onboardingLoading}
        onConfigureSmtp={setSmtpModalCal}
      />
      {accountCalendar && (
        <>
          <CalendarFeatureSettingsCard key={accountCalendar.id} calendar={accountCalendar} onConfigureSmtp={setSmtpModalCal} />
          <MailDeliveryCard calendarId={accountCalendar.id} />
        </>
      )}
      <WeekStartCard />
      {isConnected && isSignedInAccount && (
        <>
          <CalendarSubscriptionsCard />
          <DavConnectionCard />
          <AppPasswordsCard />
        </>
      )}
      <CalendarSmtpModal
        open={Boolean(smtpModalCal)}
        calendar={smtpModalCal ? calendars.find((c) => c.id === smtpModalCal.id) || smtpModalCal : null}
        onClose={() => {
          setSmtpModalCal(null);
          // Saving or removing an SMTP server changes which delivery modes are available.
          void queryClient.invalidateQueries({ queryKey: ['calendarMailDelivery'] });
        }}
      />
    </SettingsPage>
  );
}
