'use client';

import React, { useState } from 'react';
import type { Account, AccountFormData } from '@/types';
import { formFromAccount } from '@/lib/accountProvisioning';
import { smtpFromForm, validateSmtpForm } from '@/lib/accountUpdate';
import { useAccountUpdate, useSmtpTest } from '@/hooks/settings/useAccountServer';
import { useToastStore } from '@/stores/useToastStore';
import { SmtpServerFields } from './SmtpServerFields';
import { SmtpCheckRow } from './SmtpCheckRow';

interface EnableSendingFormProps {
  account: Account;
}

/**
 * Outgoing server settings for an account that can only read mail. "Enable
 * sending" saves them with PATCH /accounts/:id, which checks SMTP first; the
 * account list then reloads and the banner hosting this form goes away.
 */
export function EnableSendingForm({ account }: EnableSendingFormProps) {
  const [form, setForm] = useState<AccountFormData>(() => formFromAccount(account));
  const smtpTest = useSmtpTest();
  const { saving, error, setError, save } = useAccountUpdate();
  const addToast = useToastStore((s) => s.addToast);

  const updateForm = (updates: Partial<AccountFormData>) => {
    setForm((prev) => ({ ...prev, ...updates }));
    smtpTest.reset();
    setError(null);
  };

  const enable = async () => {
    const invalid = validateSmtpForm(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    const saved = await save(account.id, { smtp: smtpFromForm(form) });
    if (saved?.smtpWarning) {
      addToast({ title: 'Saved, but sending is off', description: saved.smtpWarning, type: 'warning' });
    } else if (saved) {
      addToast({ title: 'Sending is on', description: `You can now send mail from ${account.email}.`, type: 'success' });
    }
  };

  return (
    <div className="space-y-3 [&>div:first-child]:border-t-0">
      <SmtpServerFields form={form} onChange={updateForm} />
      <SmtpCheckRow
        test={smtpTest}
        onTest={() => void smtpTest.test(form)}
        onEnable={() => void enable()}
        enabling={saving}
        saveError={error}
      />
    </div>
  );
}
