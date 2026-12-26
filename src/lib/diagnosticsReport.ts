import { getClientConfig } from '@/config/clientConfig';
import type { ConnectionStatusResponse } from '@/lib/api/handlers/account';
import type { ServerCapabilityReport } from '@/lib/api/handlers/capabilities';
import type { ImapJobInfo } from '@/lib/api/handlers/jobs';

/**
 * Capability names the server advertised. imap-api sends them as `rawMerged`
 * (pre- and post-login merged); older responses used `raw`.
 */
export function capabilityNames(report: ServerCapabilityReport | null | undefined): string[] {
  const loose = report as (ServerCapabilityReport & { rawMerged?: unknown }) | null | undefined;
  const list = Array.isArray(loose?.rawMerged) ? loose.rawMerged : Array.isArray(loose?.raw) ? loose.raw : [];
  return list.filter((c): c is string => typeof c === 'string').map((c) => c.toUpperCase());
}

export const hasCapability = (names: readonly string[], name: string): boolean =>
  names.some((c) => c === name || c.startsWith(`${name}=`));

export interface DiagnosticsInput {
  connection: ConnectionStatusResponse | undefined;
  capabilities: ServerCapabilityReport | null | undefined;
  jobs: ImapJobInfo[] | undefined;
}

/**
 * A plain-text report for support. Built on demand and only copied to the
 * clipboard by the user; nothing is sent anywhere. Holds no credentials or mail.
 */
export function buildDiagnosticsReport({ connection, capabilities, jobs }: DiagnosticsInput): string {
  const config = getClientConfig();
  const report = {
    generatedAt: new Date().toISOString(),
    app: { name: config.appName, version: config.appVersion, environment: config.nodeEnv, apiVersion: config.apiVersion },
    browser: {
      userAgent: navigator.userAgent,
      language: navigator.language,
      online: navigator.onLine,
      serviceWorker: 'serviceWorker' in navigator,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    connection: connection
      ? { connected: connection.connected, idling: connection.idling ?? null, inboxEverySeconds: connection.inboxEverySeconds ?? null, mailbox: connection.currentMailbox ?? null }
      : 'unavailable',
    capabilities: capabilities ? capabilityNames(capabilities) : 'unavailable',
    recentJobs: (jobs ?? []).map((j) => ({ type: j.type, status: j.status, error: j.error, createdAt: j.createdAt })),
  };
  return JSON.stringify(report, null, 2);
}
