'use client';

import { useSession } from '@/components/providers/SessionProvider';
import { useStartupRoute } from '@/hooks/startup/useStartupRoute';
import { useComposeSessionRestore } from '@/hooks/startup/useComposeSessionRestore';

/** Applies Settings > Start up once the user is signed in. Renders nothing. */
export function StartupBridge() {
  const { isAuthenticated } = useSession();
  useStartupRoute(isAuthenticated);
  useComposeSessionRestore(isAuthenticated);
  return null;
}
