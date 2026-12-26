'use client';

import React from 'react';
import { ShieldCheck, ShieldX, ShieldAlert, ShieldQuestion } from '@/components/ui/icons';
import { verdictTone, type AuthCheck, type VerdictTone } from '@/lib/headerInspector';
import { cn } from '@/lib/utils';

const TONE: Record<VerdictTone, { icon: React.ElementType; card: string; badge: string }> = {
  good: {
    icon: ShieldCheck,
    card: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30',
    badge: 'bg-emerald-700 text-white',
  },
  bad: {
    icon: ShieldX,
    card: 'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30',
    badge: 'bg-red-600 text-white',
  },
  warn: {
    icon: ShieldAlert,
    card: 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30',
    badge: 'bg-amber-500 text-white',
  },
  neutral: {
    icon: ShieldQuestion,
    card: 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50',
    badge: 'bg-neutral-400 dark:bg-neutral-600 text-white',
  },
};

interface AuthVerdictsProps {
  checks: AuthCheck[];
  server: string | null;
}

export function AuthVerdicts({ checks, server }: AuthVerdictsProps) {
  return (
    <section>
      <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-neutral-500 mb-2">
        Authentication{server ? <span className="normal-case font-normal tracking-normal"> · checked by {server}</span> : null}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {checks.map((check) => {
          const tone = TONE[verdictTone(check.verdict)];
          const Icon = tone.icon;
          return (
            <div key={check.method} className={cn('rounded-lg border p-2.5 min-w-0', tone.card)}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase text-neutral-800 dark:text-neutral-100">
                  <Icon className="w-3.5 h-3.5" />
                  {check.method}
                </span>
                <span className={cn('px-1.5 py-0.5 rounded text-[0.625rem] font-bold uppercase', tone.badge)}>{check.verdict}</span>
              </div>
              <p className="mt-1.5 text-[0.6875rem] text-neutral-600 dark:text-neutral-400 break-words line-clamp-3" title={check.detail}>
                {check.detail || (check.source ? `From ${check.source}` : '')}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
