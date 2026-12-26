import type { MailboxChangeEventPayload, MailboxChangeMessage } from '@/lib/api/handlers/stream';
import { findRegisteredFolderByPath } from '@/lib/folders';
import { newMessageCount } from '@/lib/liveSync';
import { alertNewMail, announceNewMailInApp, incomingMailPrefs } from '@/lib/newMailAlert';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useMailStore } from '@/stores/useMailStore';
import { useNotificationCenterStore } from '@/stores/useNotificationCenterStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  isFromVip,
  needsMailFacts,
  passesInAppRules,
  passesPushAudience,
  toPushAudience,
  type InAppRules,
  type MailIdentity,
} from './mailAudience';
import { buildMailToastActions } from './mailToastActions';
import { loadNewMailFacts } from './newMailFacts';
import { currentQuietHours, isWithinQuietHours, vipSenderAddresses } from './quietHours';

const isVisible = () => typeof document !== 'undefined' && document.visibilityState === 'visible';

function bannerText(messages: readonly MailboxChangeMessage[], total: number) {
  const latest = messages[messages.length - 1];
  return {
    title: total > 1 ? `${total} new messages` : latest?.from || 'New message',
    body: total > 1 ? `Latest: ${latest?.subject || '(No subject)'}` : latest?.subject || '(No subject)',
  };
}

/**
 * The account's "Incoming mail" preferences decide the sound and whether a
 * banner shows at all; the global in-app sound switch can mute that sound.
 */
function showBanner(event: MailboxChangeEventPayload, messages: readonly MailboxChangeMessage[], total: number) {
  const settings = useGeneralSettingsStore.getState();
  const withSound = settings.inAppSoundEnabled && isVisible();
  const allowed = withSound ? announceNewMailInApp().showBanner : incomingMailPrefs().showAlert;
  if (!allowed) return;
  const latest = messages[messages.length - 1];
  const { title, body } = bannerText(messages, total);
  useToastStore.getState().addToast({
    title,
    description: body,
    type: 'info',
    actions: buildMailToastActions(settings.notificationInAppActions, event.path, latest?.uid),
  });
}

function recordInCenter(event: MailboxChangeEventPayload, count: number) {
  const latest = event.messages?.[event.messages.length - 1];
  useNotificationCenterStore.getState().addNotification({
    title: latest?.from ? `Email from ${latest.from}` : 'New Email Received',
    detail: latest?.subject || `${count} new message${count === 1 ? '' : 's'} in ${event.path}`,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: 'mail',
  });
}

/**
 * New Inbox mail: always logged in the notification center; an in-app banner
 * (and sound) when it passes the in-app rules; a system notification while the
 * tab is hidden when it passes the push audience. During quiet hours both stay
 * off, except for VIP senders when "let VIPs through" is on.
 */
export async function notifyNewMail(event: MailboxChangeEventPayload, identity: MailIdentity | null): Promise<void> {
  const count = newMessageCount(event);
  if (count === 0) return;
  recordInCenter(event, count);

  const settings = useGeneralSettingsStore.getState();
  const quietHours = currentQuietHours();
  const quiet = isWithinQuietHours(quietHours);
  if (quiet && !quietHours.allowVip) return;

  const inApp: InAppRules | null = settings.inAppNotificationsEnabled
    ? { audience: settings.inAppNotificationAudience, mentionsOnly: settings.inAppMentionsOnly }
    : null;
  const push = settings.pushNotificationsEnabled && !isVisible() ? toPushAudience(settings.pushNotificationAudience) : null;
  if (!inApp && !push) return;

  const messages = event.messages ?? [];
  if (!quiet && (!needsMailFacts(inApp, push) || messages.length === 0)) {
    if (inApp) showBanner(event, messages, count);
    if (push) await alertNewMail(event, count);
    return;
  }

  const folderId = findRegisteredFolderByPath(event.path, useMailStore.getState().selectedAccountId)?.id;
  const vip = vipSenderAddresses();
  const facts = (await loadNewMailFacts(event.path, messages, folderId)).filter(
    (f) => !quiet || isFromVip(f.from, vip)
  );
  const pick = (uids: Set<number>) => messages.filter((m) => uids.has(m.uid));

  if (inApp) {
    const shown = pick(new Set(facts.filter((f) => passesInAppRules(f, inApp, identity, vip)).map((f) => f.uid)));
    if (shown.length > 0) showBanner(event, shown, shown.length);
  }
  if (push) {
    const alerted = pick(new Set(facts.filter((f) => passesPushAudience(f, push, identity)).map((f) => f.uid)));
    if (alerted.length > 0) await alertNewMail({ ...event, messages: alerted }, alerted.length);
  }
}
