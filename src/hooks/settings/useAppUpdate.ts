'use client';

import { useCallback, useState } from 'react';
import { getClientConfig } from '@/config/clientConfig';
import { useClientValue } from '@/hooks/useClientValue';
import { getAppWorker } from '@/lib/offline/serviceWorkerBridge';

export type UpdateStatus = 'idle' | 'checking' | 'current' | 'available' | 'error';

const readVersion = () => getClientConfig().appVersion;
const readName = () => getClientConfig().appName;
const readEnv = () => getClientConfig().nodeEnv;

/** The version the server is serving now, read from the runtime config it generates. */
async function fetchDeployedVersion(): Promise<string | null> {
  const res = await fetch(`/config.js?ts=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return null;
  return /"appVersion"\s*:\s*"([^"]+)"/.exec(await res.text())?.[1] ?? null;
}

/** Whether the service worker found a newer app shell. */
async function workerHasUpdate(): Promise<boolean> {
  const registration = await getAppWorker();
  if (!registration) return false;
  await registration.update().catch(() => undefined);
  return Boolean(registration.waiting || registration.installing);
}

/**
 * About → Check for updates: compares the running build with the one the
 * server now deploys and asks the service worker to look for a new shell.
 */
export function useAppUpdate() {
  const version = useClientValue(readVersion, '');
  const appName = useClientValue(readName, 'AirSend');
  const environment = useClientValue(readEnv, '');
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [deployedVersion, setDeployedVersion] = useState<string | null>(null);

  const check = useCallback(async () => {
    setStatus('checking');
    try {
      const [deployed, newShell] = await Promise.all([fetchDeployedVersion(), workerHasUpdate()]);
      setDeployedVersion(deployed);
      setStatus(newShell || (deployed !== null && deployed !== readVersion()) ? 'available' : 'current');
    } catch {
      setStatus('error');
    }
  }, []);

  const apply = useCallback(() => window.location.reload(), []);

  return { appName, version, environment, status, deployedVersion, check, apply };
}
