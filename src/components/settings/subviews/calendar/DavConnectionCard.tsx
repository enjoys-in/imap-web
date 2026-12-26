'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Smartphone } from '@/components/ui/icons';
import { getDavConnectionInfo } from '@/lib/api/handlers/calendarAdmin';
import { getSignedInEmail } from '@/lib/api/handlers/calendar';
import { SettingsCard, SettingsField } from '@/components/settings/ui';
import { CopyField } from './CopyField';

const CLIENT_STEPS = [
  {
    name: 'iPhone / iPad',
    steps: 'Settings → Calendar → Accounts → Add Account → Other → Add CalDAV Account (and Add CardDAV Account for contacts). Enter the server, your email and an app password.',
  },
  {
    name: 'macOS Calendar & Contacts',
    steps: 'Calendar → Settings → Accounts → + → Other CalDAV Account → Account type “Manual”. Use the same details in Contacts → Add Account → Other Contacts Account → CardDAV.',
  },
  {
    name: 'Thunderbird',
    steps: 'New → Calendar → On the Network → enter your email and the calendar URL, then the app password. For contacts: Address Book → New CardDAV Address Book with the contacts URL.',
  },
];

/** CalDAV / CardDAV server details for connecting other apps to AirSend Calendar & Contacts. */
export function DavConnectionCard() {
  const { data, isLoading, isError } = useQuery({ queryKey: ['calendarDavInfo'], queryFn: getDavConnectionInfo });
  const email = getSignedInEmail();

  return (
    <SettingsCard
      title="Use AirSend Calendar & Contacts in other apps"
      icon={Smartphone}
      description="Apple Calendar, iOS, macOS and Thunderbird connect over CalDAV (calendars) and CardDAV (contacts)."
    >
      {isLoading ? (
        <div className="h-24 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />
      ) : isError || !data ? (
        <p className="text-[0.6875rem] text-red-600 dark:text-red-400">The calendar server could not be reached.</p>
      ) : (
        <>
          <SettingsField label="Server" description="Most apps find the rest from this address." stacked>
            <CopyField value={data.serverUrl} label="Server address" />
          </SettingsField>
          <SettingsField label="Username" stacked>
            <CopyField value={email || '—'} label="Username" />
          </SettingsField>
          <SettingsField label="Calendar URL (CalDAV)" stacked>
            <CopyField value={data.calendarsUrl} label="CalDAV URL" />
          </SettingsField>
          <SettingsField label="Contacts URL (CardDAV)" stacked>
            <CopyField value={data.contactsUrl} label="CardDAV URL" />
          </SettingsField>
          <div className="space-y-2">
            {CLIENT_STEPS.map((client) => (
              <details key={client.name} className="group">
                <summary className="cursor-pointer font-semibold text-neutral-800 dark:text-neutral-200">{client.name}</summary>
                <p className="mt-1 pl-3 text-[0.6875rem] text-neutral-500 leading-relaxed">{client.steps}</p>
              </details>
            ))}
          </div>
        </>
      )}
    </SettingsCard>
  );
}
