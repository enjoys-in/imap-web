'use client';

import React, { useState } from 'react';
import { KeyRound, Loader2, X } from '@/components/ui/icons';
import { accountsApi } from '@/lib/api';
import { sessionIndexOf } from '@/lib/accounts/signedInAccounts';
import { openAccountMailbox } from '@/lib/accounts/switchAccount';

interface ReauthAccountDialogProps {
  email: string;
  onClose: () => void;
}

/**
 * Signs one account in again after its session expired. The new session
 * replaces only that account's; then its mailbox opens.
 */
export function ReauthAccountDialog({ email, onClose }: ReauthAccountDialogProps) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setBusy(true);
    setError(null);
    try {
      const res = await accountsApi.login(email, password);
      if (!res.token) throw new Error(res.message || 'The server did not return a session.');
      openAccountMailbox(Math.max(0, sessionIndexOf(email)));
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Sign-in failed.');
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Sign in to ${email} again`}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] shadow-2xl"
      >
        <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#0078d4]" />
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Sign in again</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          <p className="text-xs text-neutral-600 dark:text-neutral-400">
            The session for <span className="font-medium text-neutral-900 dark:text-neutral-100">{email}</span> has
            expired. Enter its password to keep using it. Your other accounts stay signed in.
          </p>
          <input
            type="password"
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            aria-label="Password"
            className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:border-[#0078d4]"
          />
          {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 p-4 pt-0">
          <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={busy || !password} className="px-3 py-1.5 text-xs rounded-md bg-[#0078d4] text-white hover:bg-[#106ebe] disabled:opacity-50 flex items-center gap-1.5 cursor-pointer">
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Sign in
          </button>
        </div>
      </form>
    </div>
  );
}
