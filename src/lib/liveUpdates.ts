import type { ConnectionStatusResponse } from '@/lib/api/handlers/account';

function every(seconds: number): string {
  if (seconds < 60) return seconds === 1 ? 'every second' : `every ${seconds} seconds`;
  const minutes = Math.round(seconds / 60);
  return minutes === 1 ? 'every minute' : `every ${minutes} minutes`;
}

export function liveUpdatesLabel(status: ConnectionStatusResponse): string {
  if (!status.connected) return 'Not connected';
  if (status.idling) {
    return status.foldersEverySeconds
      ? `Live: new mail arrives instantly, folders checked ${every(status.foldersEverySeconds)}`
      : 'Live: new mail arrives instantly';
  }
  const seconds = status.inboxEverySeconds;
  if (!seconds) return 'Connected';
  return seconds < 60 ? `Live, checking ${every(seconds)}` : `Checking ${every(seconds)}`;
}

export const isLive = (status: ConnectionStatusResponse | undefined): boolean =>
  Boolean(status?.connected && (status.idling || (status.inboxEverySeconds && status.inboxEverySeconds < 60)));
