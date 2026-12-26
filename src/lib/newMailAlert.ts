import type { MailboxChangeEventPayload } from '@/lib/api/handlers/stream';
import { showMailNotification } from '@/lib/webPush';
import { playNewMailSound } from '@/lib/newMailSound';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import { useMailStore } from '@/stores/useMailStore';
import type { IncomingMailSettings } from '@/types/perAccountSettings';

const isHidden = (): boolean => typeof document !== 'undefined' && document.visibilityState === 'hidden';

/** The signed-in account's "Incoming mail" preferences (the live stream is for that account). */
export function incomingMailPrefs(): IncomingMailSettings {
  const accountId = useMailStore.getState().selectedAccountId;
  return useAccountSettingsStore.getState().getSettings(accountId).incoming;
}

/**
 * In-app side of a new-mail event: plays the account's sound and says whether
 * to show the banner.
 */
export function announceNewMailInApp(): { showBanner: boolean } {
  const prefs = incomingMailPrefs();
  if (prefs.playSound) playNewMailSound(prefs);
  return { showBanner: prefs.showAlert };
}

export async function alertNewMail(event: MailboxChangeEventPayload, count: number): Promise<boolean> {
  if (!isHidden() || count <= 0) return false;

  const { pushNotificationsEnabled, pushIncludePreview } = useGeneralSettingsStore.getState();
  if (!pushNotificationsEnabled || !incomingMailPrefs().useSystemNotification) return false;

  const latest = event.messages?.[event.messages.length - 1];
  const preview = pushIncludePreview && latest;

  await showMailNotification({
    title: count > 1 ? `${count} new messages` : preview ? latest.from || 'New message' : 'New message',
    body: preview ? latest.subject || '(No subject)' : 'You have new email',
    tag: latest ? `airsend-${event.path}-${latest.uid}` : `airsend-${event.path}`,
    folder: event.path,
    uid: latest?.uid,
  });
  return true;
}
