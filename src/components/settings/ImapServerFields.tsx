'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from '@/components/ui/icons';
import { AccountFormData, TransportSecurity } from '@/types';
import { ThemedSelect } from '@/components/ui/ThemedSelect';

interface ImapServerFieldsProps {
  form: AccountFormData;
  onChange: (updates: Partial<AccountFormData>) => void;
  /** The username is the account itself, so an existing account cannot change it. */
  lockUsername?: boolean;
}

export function ImapServerFields({ form, onChange, lockUsername = false }: ImapServerFieldsProps) {
  const [showPass, setShowPass] = useState(false);
  const inputClass =
    'w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 text-xs focus:outline-none focus:border-accent transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

  return (
    <div className="space-y-2.5 pt-3 border-t border-neutral-200 dark:border-neutral-800">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
        <ShieldCheck className="w-3.5 h-3.5 text-accent-fg" />
        <span>Incoming Mail Server (IMAP)</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="sm:col-span-2">
          <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">IMAP Server</label>
          <input
            type="text"
            required
            value={form.imapHost}
            onChange={(e) => onChange({ imapHost: e.target.value })}
            placeholder="imap.domain.com"
            className={inputClass}
          />
        </div>
        <div>
          <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Port</label>
          <input
            type="number"
            value={form.imapPort}
            onChange={(e) => onChange({ imapPort: Number(e.target.value) })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Encryption</label>
          <ThemedSelect
            value={form.imapSecurity}
            options={[{ value: 'SslOnConnect' as TransportSecurity, label: 'SSL/TLS (Port 993)' }, { value: 'StartTls' as TransportSecurity, label: 'STARTTLS (Port 143)' }, { value: 'None' as TransportSecurity, label: 'None (Unencrypted)' }]}
            onChange={(v) => onChange({ imapSecurity: v })}
            aria-label="Security"
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Username</label>
          <input
            type="text"
            value={form.imapUsername}
            onChange={(e) => onChange({ imapUsername: e.target.value })}
            disabled={lockUsername}
            placeholder="Username / Email"
            className={inputClass}
          />
        </div>
        <div>
          <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Password</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={form.imapPassword}
              onChange={(e) => onChange({ imapPassword: e.target.value })}
              placeholder={lockUsername ? 'Leave empty to keep the current one' : 'App password'}
              className={`${inputClass} pr-7`}
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
            >
              {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
