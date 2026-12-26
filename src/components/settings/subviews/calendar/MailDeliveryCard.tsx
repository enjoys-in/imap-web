'use client';

import React from 'react';
import { Send } from '@/components/ui/icons';
import type { MailDeliveryMode } from '@/lib/api/handlers/calendarAdmin';
import { useMailDelivery } from '@/hooks/settings/useMailDelivery';
import { SettingsCard, SettingsChoiceGrid } from '@/components/settings/ui';

const EXPLAIN: Record<MailDeliveryMode, string> = {
  auto: 'Your own SMTP server while it works, then the mail relay, then the server SMTP.',
  smtp: 'Only the SMTP server saved for this calendar.',
  relay: 'Only the mail relay of your mail system.',
  system: 'Only the calendar server’s own SMTP account.',
};

const ROUTE_LABEL = { smtp: 'your SMTP server', relay: 'the mail relay', system: 'the server SMTP' } as const;

/** Per-calendar choice of how invitations, updates and RSVPs are emailed. */
export function MailDeliveryCard({ calendarId }: { calendarId: string }) {
  const { delivery, isLoading, error, setMode, isSaving } = useMailDelivery(calendarId);

  const options = (delivery?.options ?? []).map((o) => ({
    value: o.mode,
    label: o.available ? o.label : `${o.label} (unavailable)`,
    description: `${EXPLAIN[o.mode]}${o.from_email ? ` Sends as ${o.from_email}.` : ''}`,
  }));

  return (
    <SettingsCard
      title="Invitation delivery"
      icon={Send}
      description="How this calendar emails meeting invitations, updates, cancellations and RSVPs."
    >
      {isLoading ? (
        <div className="h-16 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />
      ) : error || !delivery ? (
        <p className="text-[0.6875rem] text-red-600 dark:text-red-400">{error || 'Delivery settings are unavailable.'}</p>
      ) : (
        <div className="space-y-2">
          <SettingsChoiceGrid
            options={options}
            value={delivery.mode}
            onSelect={(mode) => {
              const option = delivery.options.find((o) => o.mode === mode);
              if (option?.available && mode !== delivery.mode && !isSaving) setMode(mode);
            }}
          />
          <p className="text-[0.6875rem] text-neutral-500">
            {delivery.route
              ? `The next email goes out through ${ROUTE_LABEL[delivery.route]}.`
              : `Emails are not being sent right now${delivery.reason ? `: ${delivery.reason}` : '.'}`}
          </p>
        </div>
      )}
    </SettingsCard>
  );
}
