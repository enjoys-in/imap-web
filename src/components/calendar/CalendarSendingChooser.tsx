'use client';

import React from 'react';
import { Building2, Check, Mail, Server } from '@/components/ui/icons';
import type { SendingChoice } from '@/lib/calendarDelivery';
import { cn } from '@/lib/utils';

export interface SendingOption {
  value: SendingChoice;
  label: string;
  description: string;
  available: boolean;
  isCurrent: boolean;
}

const ICONS: Record<SendingChoice, React.ComponentType<{ className?: string }>> = {
  airsend: Building2,
  account: Mail,
  custom: Server,
};

interface CalendarSendingChooserProps {
  options: SendingOption[];
  value: SendingChoice;
  onChange: (value: SendingChoice) => void;
}

export function CalendarSendingChooser({ options, value, onChange }: CalendarSendingChooserProps) {
  return (
    <div role="radiogroup" aria-label="How invitations are sent" className="space-y-2">
      {options.map((option) => {
        const Icon = ICONS[option.value];
        const isOn = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isOn}
            disabled={!option.available}
            onClick={() => onChange(option.value)}
            className={cn(
              'w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-colors',
              isOn ? 'border-accent bg-accent/10 ring-1 ring-accent' : 'border-line hover:border-line-strong',
              option.available ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
            )}
          >
            <Icon className={cn('w-4 h-4 mt-0.5 shrink-0', isOn ? 'text-accent-fg' : 'text-fg-muted')} />
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2 text-xs font-semibold text-fg">
                {option.label}
                {option.isCurrent && (
                  <span className="inline-flex items-center gap-0.5 text-[0.625rem] font-medium text-emerald-700 dark:text-emerald-300">
                    <Check className="w-3 h-3" />
                    In use
                  </span>
                )}
              </span>
              <span className="block text-[0.6875rem] text-fg-muted mt-0.5">{option.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
