'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Mail } from '@/components/ui/icons';
import { useMailDelivery } from '@/hooks/settings/useMailDelivery';
import { deliveryDescription } from '@/lib/calendarDelivery';
import { cn } from '@/lib/utils';

interface CalendarDeliveryBadgeProps {
  calendarId: string;
  variant: 'icon' | 'pill';
}

export function CalendarDeliveryBadge({ calendarId, variant }: CalendarDeliveryBadgeProps) {
  const { delivery } = useMailDelivery(calendarId);
  if (!delivery) return null;
  const canSend = Boolean(delivery.route);
  const description = deliveryDescription(delivery);

  if (variant === 'icon') {
    const Icon = canSend ? Mail : AlertTriangle;
    return (
      <span title={description} aria-label={description} className={cn('p-0.5', canSend ? 'text-emerald-500' : 'text-amber-500')}>
        <Icon className="w-3.5 h-3.5" />
      </span>
    );
  }

  const Icon = canSend ? CheckCircle2 : AlertTriangle;
  return (
    <span
      title={description}
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[0.6875rem] font-medium border max-w-[220px]',
        canSend
          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800/60'
      )}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span className="truncate">{canSend ? 'Sends invitations' : "Can't email invitations"}</span>
    </span>
  );
}
