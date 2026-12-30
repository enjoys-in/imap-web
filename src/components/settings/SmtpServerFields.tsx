'use client';

import React, { useId, useState } from 'react';
import { Eye, EyeOff, Send } from '@/components/ui/icons';
import { AccountFormData, TransportSecurity } from '@/types';
import { ThemedSelect } from '@/components/ui/ThemedSelect';

const SMTP_PORTS = [587, 2587, 465];

interface SmtpServerFieldsProps {
  form: AccountFormData;
  onChange: (updates: Partial<AccountFormData>) => void;
}

export function SmtpServerFields({ form, onChange }: SmtpServerFieldsProps) {
  const [showPass, setShowPass] = useState(false);
  const portsId = useId();
  const inputClass =
    'w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 text-xs focus:outline-none focus:border-accent transition-colors';

  return (
    <div className="space-y-2.5 pt-3 border-t border-neutral-200 dark:border-neutral-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
          <Send className="w-3.5 h-3.5 text-accent-fg" />
          <span>Outgoing Mail Server (SMTP)</span>
        </div>

        <label className="flex items-center gap-1.5 text-[0.6875rem] text-neutral-500 dark:text-neutral-400 cursor-pointer">
          <input
            type="checkbox"
            checked={form.useSameAuth}
            onChange={(e) => onChange({ useSameAuth: e.target.checked })}
            className="accent-accent rounded"
          />
          <span>Use same credentials as IMAP</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="sm:col-span-2">
          <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">SMTP Server</label>
          <input
            type="text"
            required
            value={form.smtpHost}
            onChange={(e) => onChange({ smtpHost: e.target.value })}
            placeholder="smtp.domain.com"
            className={inputClass}
          />
        </div>
        <div>
          <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Port</label>
          <input
            type="number"
            value={form.smtpPort}
            list={portsId}
            onChange={(e) => onChange({ smtpPort: Number(e.target.value) })}
            className={inputClass}
          />
          <datalist id={portsId}>
            {SMTP_PORTS.map((port) => (
              <option key={port} value={port} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Encryption</label>
          <ThemedSelect
            value={form.smtpSecurity}
            options={[{ value: 'StartTls' as TransportSecurity, label: 'STARTTLS (Port 587 or 2587)' }, { value: 'SslOnConnect' as TransportSecurity, label: 'SSL/TLS (Port 465)' }, { value: 'None' as TransportSecurity, label: 'None (Unencrypted)' }]}
            onChange={(v) => onChange({ smtpSecurity: v })}
            aria-label="Security"
            className={`${inputClass} w-full`}
          />
        </div>

        {!form.useSameAuth && (
          <>
            <div>
              <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">SMTP Username</label>
              <input
                type="text"
                value={form.smtpUsername}
                onChange={(e) => onChange({ smtpUsername: e.target.value })}
                placeholder="Username"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">SMTP Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.smtpPassword}
                  onChange={(e) => onChange({ smtpPassword: e.target.value })}
                  placeholder="Password"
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
          </>
        )}
      </div>
    </div>
  );
}
