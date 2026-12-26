'use client';

import { useSyncExternalStore } from 'react';
import { isUnifiedInboxHash } from '@/lib/accounts/unifiedInbox';

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

/** True while the URL hash is `#all-inboxes`. */
export function useUnifiedInboxHash(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isUnifiedInboxHash(window.location.hash),
    () => false
  );
}
