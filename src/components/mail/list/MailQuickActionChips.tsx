'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus, Check, Copy, Loader2 } from '@/components/ui/icons';
import { addInviteToCalendar, copyCode, findCode, inviteAttachment, mayHaveCode } from '@/lib/quickActions';
import type { MailMessageMetadata } from '@/types';

const DONE_MS = 2500;

interface QuickChipProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  onRun: () => Promise<boolean>;
}

function QuickChip({ label, icon: Icon, title, onRun }: QuickChipProps) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const run = async (event: React.MouseEvent) => {
    event.stopPropagation();
    if (state === 'busy') return;
    setState('busy');
    const ok = await onRun();
    setState(ok ? 'done' : 'idle');
    if (ok) window.setTimeout(() => setState('idle'), DONE_MS);
  };
  const Current = state === 'busy' ? Loader2 : state === 'done' ? Check : Icon;
  return (
    <button
      type="button"
      data-ui="quick-chip"
      title={title}
      onClick={(event) => void run(event)}
      onDoubleClick={(event) => event.stopPropagation()}
      className="relative z-20 animate-in fade-in shrink-0 inline-flex items-center gap-1 h-5 px-1.5 rounded border border-accent/40 bg-[color-mix(in_srgb,var(--accent)_12%,var(--bg-base))] hover:border-accent text-accent-fg text-[0.6875rem] font-semibold cursor-pointer"
    >
      <Current className={state === 'busy' ? 'w-3 h-3 animate-spin' : 'w-3 h-3'} />
      <span>{label}</span>
    </button>
  );
}

function CodeChip({ email }: { email: MailMessageMetadata }) {
  const { data: otp } = useQuery({
    queryKey: ['mail-code', email.folderId, email.id],
    queryFn: () => findCode(email),
    staleTime: Infinity,
    retry: false,
  });
  if (!otp) return null;
  return <QuickChip label={otp.formattedCode} icon={Copy} title="Copy verification code" onRun={() => copyCode(otp)} />;
}

export function MailQuickActionChips({ email }: { email: MailMessageMetadata }) {
  return (
    <>
      {mayHaveCode(email) && <CodeChip email={email} />}
      {inviteAttachment(email) && (
        <QuickChip label="Add to calendar" icon={CalendarPlus} title="Add this invitation to your calendar" onRun={() => addInviteToCalendar(email)} />
      )}
    </>
  );
}
