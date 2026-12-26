'use client';

import React, { useState } from 'react';
import { Check, Info, Mail, X } from '@/components/ui/icons';
import type { AccountFormData } from '@/types';
import { detectPresetByEmail } from '@/lib/emailServerPresets';
import { EMPTY_ACCOUNT_FORM } from '@/lib/accountProvisioning';
import { useAccountProvisioning } from '@/hooks/settings/useAccountProvisioning';
import { SETTINGS_INPUT_CLASS } from '@/components/settings/ui';
import { ImapServerFields } from './ImapServerFields';
import { SmtpServerFields } from './SmtpServerFields';
import { ProvisioningStatus } from './ProvisioningStatus';

interface AddAccountModalProps {
  onClose: () => void;
}

/**
 * Connects another IMAP/SMTP mailbox. imap-api verifies both servers and then
 * signs this browser in to the new mailbox; the previous one stays set up.
 */
export function AddAccountModal({ onClose }: AddAccountModalProps) {
  const [form, setForm] = useState<AccountFormData>(EMPTY_ACCOUNT_FORM);
  const provisioning = useAccountProvisioning();
  const updateForm = (updates: Partial<AccountFormData>) => setForm((prev) => ({ ...prev, ...updates }));

  const handleEmailBlur = () => {
    if (!form.email.includes('@') || form.imapHost) return;
    const preset = detectPresetByEmail(form.email);
    updateForm({
      provider: preset.provider,
      imapHost: preset.imapHost,
      imapPort: preset.imapPort,
      imapSecurity: preset.imapSecurity,
      ...(form.smtpHost.trim()
        ? {}
        : { smtpHost: preset.smtpHost, smtpPort: preset.smtpPort, smtpSecurity: preset.smtpSecurity }),
      imapUsername: form.imapUsername || form.email,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await provisioning.run(form)) onClose();
  };

  const handleClose = () => {
    provisioning.cancel();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4" role="dialog" aria-modal="true" aria-label="Add account">
      <div className="bg-white dark:bg-surface border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-accent-fg" />
            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Add account (IMAP / SMTP)</h3>
          </div>
          <button type="button" onClick={handleClose} aria-label="Close" className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-4 space-y-3.5 text-xs overflow-y-auto">
          <p className="flex items-start gap-2 p-2.5 rounded-md bg-accent/10 text-neutral-700 dark:text-neutral-300">
            <Info className="w-3.5 h-3.5 mt-px shrink-0 text-accent-fg" />
            <span>
              AirSend opens one mailbox at a time. Connecting signs you in to the new account; the current one stays
              set up and you can sign back in to it any time.
            </span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Display name</span>
              <input
                type="text"
                value={form.displayName}
                onChange={(e) => updateForm({ displayName: e.target.value })}
                placeholder="e.g. Alex Morgan"
                className={`${SETTINGS_INPUT_CLASS} w-full`}
              />
            </label>
            <label className="block">
              <span className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Email address</span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => updateForm({ email: e.target.value })}
                onBlur={handleEmailBlur}
                placeholder="user@domain.com"
                className={`${SETTINGS_INPUT_CLASS} w-full`}
              />
            </label>
          </div>

          <ImapServerFields form={form} onChange={updateForm} />
          <SmtpServerFields form={form} onChange={updateForm} />
          <ProvisioningStatus {...provisioning} />

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-neutral-200 dark:border-neutral-800">
            <button type="button" onClick={handleClose} className="h-8 px-3 rounded text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200 cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={provisioning.isRunning}
              className="h-8 px-4 bg-accent hover:bg-accent-hover text-white font-semibold rounded flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{provisioning.isRunning ? 'Connecting…' : 'Connect account'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
