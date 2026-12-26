'use client';

import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AccountFormData } from '@/types';
import { accountsApi } from '@/lib/api';
import type { AccountUpdate, UpdatedAccount } from '@/lib/api/handlers/accountServer';
import { smtpFromForm, validateSmtpForm } from '@/lib/accountUpdate';

export interface SmtpTestState {
  status: 'idle' | 'testing' | 'ok' | 'failed';
  message: string | null;
}

const IDLE_TEST: SmtpTestState = { status: 'idle', message: null };

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/** "Test SMTP": checks the outgoing server through POST /accounts/test without saving. */
export function useSmtpTest() {
  const [state, setState] = useState<SmtpTestState>(IDLE_TEST);

  const test = useCallback(async (form: AccountFormData): Promise<boolean> => {
    const invalid = validateSmtpForm(form);
    if (invalid) {
      setState({ status: 'failed', message: invalid });
      return false;
    }
    setState({ status: 'testing', message: null });
    try {
      const result = await accountsApi.testSmtpSettings(smtpFromForm(form));
      const ok = result.smtp?.ok ?? result.ok;
      setState(
        ok
          ? { status: 'ok', message: 'SMTP works: AirSend can send mail with these settings.' }
          : { status: 'failed', message: result.smtp?.error || 'The SMTP server refused the connection.' }
      );
      return ok;
    } catch (err) {
      setState({ status: 'failed', message: errorText(err, 'The SMTP check could not be run.') });
      return false;
    }
  }, []);

  const reset = useCallback(() => setState(IDLE_TEST), []);
  return { ...state, test, reset };
}

/**
 * Saves account changes through PATCH /accounts/:id, then reloads the account
 * list so `smtpConfigured` (and the "sending is off" banner) update everywhere.
 */
export function useAccountUpdate() {
  const queryClient = useQueryClient();

  const reload = useCallback(async () => {
    await accountsApi.getAccounts({ refresh: true });
    await queryClient.invalidateQueries({ queryKey: ['accounts'] });
  }, [queryClient]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(
    async (accountId: string, update: AccountUpdate): Promise<UpdatedAccount | null> => {
      setSaving(true);
      setError(null);
      try {
        const saved = await accountsApi.updateAccount(accountId, update);
        await reload();
        return saved;
      } catch (err) {
        setError(errorText(err, 'The account could not be updated.'));
        return null;
      } finally {
        setSaving(false);
      }
    },
    [reload]
  );

  return { saving, error, setError, save, reload };
}
