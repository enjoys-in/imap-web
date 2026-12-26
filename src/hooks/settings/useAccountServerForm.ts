'use client';

import { useMemo, useState } from 'react';
import { accountsApi } from '@/lib/api';
import { getActiveSessionEmail, setActiveSession } from '@/lib/accounts/sessionVault';
import { formFromAccount } from '@/lib/accountProvisioning';
import { buildAccountUpdate, smtpFromForm, validateSmtpForm } from '@/lib/accountUpdate';
import type { AccountUpdate } from '@/lib/api/handlers/accountServer';
import { useToastStore } from '@/stores/useToastStore';
import type { Account, AccountFormData } from '@/types';
import { useAccountUpdate, useSmtpTest } from './useAccountServer';

const EDITABLE: (keyof AccountFormData)[] = [
  'displayName', 'imapHost', 'imapPort', 'imapSecurity', 'imapPassword',
  'useSameAuth', 'smtpHost', 'smtpPort', 'smtpSecurity', 'smtpUsername', 'smtpPassword',
];

async function renewSession(email: string, password: string): Promise<void> {
  const active = getActiveSessionEmail();
  const { token } = await accountsApi.login(email, password);
  if (!token) throw new Error('The server did not return a session.');
  if (active && active !== email.trim().toLowerCase()) setActiveSession(active);
}

export function useAccountServerForm(account: Account) {
  const initial = useMemo(() => formFromAccount(account), [account]);
  const [form, setForm] = useState<AccountFormData>(initial);
  const [signingIn, setSigningIn] = useState(false);
  const smtpTest = useSmtpTest();
  const update = useAccountUpdate();
  const addToast = useToastStore((s) => s.addToast);

  const updateForm = (changes: Partial<AccountFormData>) => {
    setForm((prev) => ({ ...prev, ...changes }));
    smtpTest.reset();
    update.setError(null);
  };

  const store = async (change: AccountUpdate, done: { title: string; description: string }): Promise<boolean> => {
    const saved = await update.save(account.id, change);
    if (!saved) return false;
    setForm((prev) => ({ ...prev, imapPassword: '', smtpPassword: '' }));
    addToast(
      saved.smtpWarning
        ? { title: 'Saved, but sending is off', description: saved.smtpWarning, type: 'warning' }
        : { ...done, type: 'success' }
    );
    return true;
  };

  const signInAgain = async (): Promise<boolean> => {
    if (!form.imapPassword) {
      update.setError('Enter the password for this account to sign in again.');
      return false;
    }
    setSigningIn(true);
    try {
      await renewSession(account.email, form.imapPassword);
      await update.reload();
      return true;
    } catch (error) {
      update.setError(error instanceof Error && error.message ? error.message : 'Sign-in failed.');
      return false;
    } finally {
      setSigningIn(false);
    }
  };

  const save = async (): Promise<boolean> => {
    const expired = Boolean(account.requiresSignIn);
    const { update: change, error } = buildAccountUpdate(account, initial, expired ? { ...form, imapPassword: '' } : form);
    if (expired && !error) {
      if (!(await signInAgain())) return false;
      if (!change) {
        addToast({ title: 'Signed in again', description: `${account.email} is connected.`, type: 'success' });
        return true;
      }
    }
    if (error) update.setError(error);
    if (error || !change) return false;
    return store(change, { title: 'Account updated', description: `Settings saved for ${account.email}.` });
  };

  const enableSending = async (): Promise<boolean> => {
    const invalid = validateSmtpForm(form);
    if (invalid) {
      update.setError(invalid);
      return false;
    }
    return store(
      { smtp: smtpFromForm(form) },
      { title: 'Sending is on', description: `You can now send mail from ${account.email}.` }
    );
  };

  return {
    form,
    smtpTest,
    saving: update.saving || signingIn,
    error: update.error,
    sendingOff: account.smtpConfigured === false,
    isDirty: EDITABLE.some((key) => form[key] !== initial[key]),
    updateForm,
    discard: () => {
      setForm(initial);
      update.setError(null);
    },
    save,
    enableSending,
  };
}
