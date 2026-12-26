'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { setAuthToken } from '@/lib/api/client';
import { readMailOAuthResult } from '@/lib/api/handlers/mailOAuth';
import { useSession } from '@/components/providers/sessionContext';
import { ROUTES, STORAGE_KEYS } from '@/constants';

/**
 * Where the server sends the browser after Google / Microsoft sign-in, with
 * `#token=…&mid=…&email=…&provider=…` or `#error=…` in the fragment.
 */
export default function MailOAuthReturnPage() {
  const router = useRouter();
  const { refreshSession } = useSession();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const result = readMailOAuthResult(window.location.hash);
    // Drop the token from the address bar and history right away.
    window.history.replaceState(null, '', window.location.pathname);

    if (result.error || !result.token) {
      setError(result.error || 'Sign-in did not complete. Please try again.');
      return;
    }
    setAuthToken(result.token);
    try {
      sessionStorage.removeItem(STORAGE_KEYS.LOGGED_OUT);
    } catch {
      // storage unavailable: nothing to clear
    }
    void Promise.resolve(refreshSession()).finally(() => router.replace(ROUTES.INBOX));
  }, [refreshSession, router]);

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gray-50 dark:bg-gray-950">
      <div className="max-w-sm w-full rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 text-center space-y-3">
        {error ? (
          <>
            <h1 className="text-base font-semibold text-gray-900 dark:text-gray-100">Sign-in failed</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">{error}</p>
            <button
              type="button"
              onClick={() => router.replace(ROUTES.LOGIN)}
              className="mt-2 inline-flex h-9 items-center rounded-xl bg-[#0078d4] px-4 text-sm font-medium text-white hover:bg-[#106ebe]"
            >
              Back to sign in
            </button>
          </>
        ) : (
          <>
            <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#0078d4] border-t-transparent" />
            <p className="text-sm text-gray-600 dark:text-gray-400">Signing you in…</p>
          </>
        )}
      </div>
    </main>
  );
}
