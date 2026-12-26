'use client';

import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AccountFormData } from '@/types';
import { accountsApi } from '@/lib/api';
import type { SetupProgressEvent } from '@/lib/api/handlers/account';
import { ingestSessionPayload } from '@/lib/ingestSession';
import { toProvisioningPayload, validateAccountForm } from '@/lib/accountProvisioning';
import { useSession } from '@/components/providers/SessionProvider';
import { setActiveSession } from '@/lib/accounts/sessionVault';
import { currentSessionEmail } from '@/lib/api/tokenStorage';

export interface ProvisioningState {
  isRunning: boolean;
  progress: number;
  message: string | null;
  error: string | null;
}

const IDLE: ProvisioningState = { isRunning: false, progress: 0, message: null, error: null };

/**
 * Connects an account through imap-api's setup stream: verifies IMAP and SMTP,
 * stores the credentials and issues a session for that mailbox. Settings of an
 * existing account are changed with PATCH /accounts/:id (useAccountServer).
 */
export function useAccountProvisioning() {
  const queryClient = useQueryClient();
  const { refreshSession } = useSession();
  const [state, setState] = useState<ProvisioningState>(IDLE);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(
    async (form: AccountFormData): Promise<boolean> => {
      const invalid = validateAccountForm(form);
      if (invalid) {
        setState({ ...IDLE, error: invalid });
        return false;
      }
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setState({ isRunning: true, progress: 5, message: 'Contacting the mail server…', error: null });

      const onProgress = (event: SetupProgressEvent) => {
        if (controller.signal.aborted) return;
        setState((prev) => ({ ...prev, progress: event.progress, message: event.message }));
      };

      const previous = currentSessionEmail();
      try {
        const result = await accountsApi.setupAccountStream(toProvisioningPayload(form), onProgress, {
          signal: controller.signal,
        });
        // The new mailbox joins the signed-in accounts (it does not replace the
        // session); this tab stays in the account it was using.
        if (previous) setActiveSession(previous);
        await ingestSessionPayload(result, { queryClient });
        await accountsApi.getAccounts({ refresh: true });
        await queryClient.invalidateQueries({ queryKey: ['accounts'] });
        await refreshSession();
        setState({ isRunning: false, progress: 100, message: 'Account connected.', error: null });
        return true;
      } catch (err) {
        if (previous) setActiveSession(previous);
        if (controller.signal.aborted) return false;
        const message = err instanceof Error ? err.message : 'The account could not be connected.';
        setState({ isRunning: false, progress: 0, message: null, error: message });
        return false;
      }
    },
    [queryClient, refreshSession]
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setState(IDLE);
  }, []);

  return { ...state, run, cancel };
}
