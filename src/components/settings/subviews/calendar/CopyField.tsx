'use client';

import React, { useState } from 'react';
import { Check, Copy } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS } from '@/components/settings/ui';
import { cn } from '@/lib/utils';

interface CopyFieldProps {
  value: string;
  label: string;
  mono?: boolean;
  className?: string;
}

/** A read-only value with a copy-to-clipboard button. */
export function CopyField({ value, label, mono = true, className }: CopyFieldProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={cn('flex items-center gap-2 min-w-0', className)}>
      {/* Shown, not edited: not focusable or clickable; the Copy button copies it. */}
      <input
        readOnly
        tabIndex={-1}
        value={value}
        aria-label={label}
        className={cn(
          SETTINGS_INPUT_CLASS,
          'flex-1 min-w-0 pointer-events-none select-none focus:border-neutral-300 dark:focus:border-neutral-700',
          mono && 'font-mono'
        )}
      />
      <button type="button" onClick={() => void copy()} className={SETTINGS_BUTTON_CLASS} aria-label={`Copy ${label}`}>
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );
}
