import type { MailboxChangeEventPayload, MailboxChangeMessage } from '@/lib/api/handlers/stream';
import { findRegisteredFolderByPath } from '@/lib/folders';
import { newMessageCount } from '@/lib/liveSync';
import { alertNewMail, announceNewMailInApp, incomingMailPrefs } from '@/lib/newMailAlert';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useMailStore } from '@/stores/useMailStore';
import { useNotificationCenterStore } from '@/stores/useNotificationCenterStore';
import { useToastStore, type ToastAction } from '@/stores/useToastStore';
import { findRow } from '@/lib/mailRows';
import { addInviteToCalendar, copyCode, findCode, inviteAttachment, mayHaveCode } from '@/lib/quickActions';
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

const CODE_LOOKUP_MS = 1500;
const QUICK_TOAST_MS = 12_000;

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
async function quickToastActions(message: MailboxChangeMessage | undefined, folderId: string | undefined): Promise<ToastAction[]> {
  if (!message?.uid || !folderId) return [];
  const id = `msg-${message.uid}`;
  const source = { id, folderId, subject: message.subject ?? '', date: new Date().toISOString() };
  const actions: ToastAction[] = [];
  if (mayHaveCode(source)) {
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), CODE_LOOKUP_MS));
    const otp = await Promise.race([findCode(source), timeout]).catch(() => null);
    if (otp) actions.push({ label: `Copy ${otp.formattedCode}`, variant: 'primary', onClick: () => void copyCode(otp) });
  }
  const row = findRow(useMailStore.getState(), id, folderId);
  if (row && inviteAttachment(row)) {
    actions.push({ label: 'Add to calendar', variant: 'primary', onClick: () => void addInviteToCalendar(row) });
  }
  return actions;
}

async function showBanner(event: MailboxChangeEventPayload, messages: readonly MailboxChangeMessage[], total: number) {
  const settings = useGeneralSettingsStore.getState();
  const withSound = settings.inAppSoundEnabled && isVisible();
  const allowed = withSound ? announceNewMailInApp().showBanner : incomingMailPrefs().showAlert;
  if (!allowed) return;
  const latest = messages[messages.length - 1];
  const { title, body } = bannerText(messages, total);
  const folderId = findRegisteredFolderByPath(event.path, useMailStore.getState().selectedAccountId)?.id;
  const quick = await quickToastActions(latest, folderId);
  useToastStore.getState().addToast({
    title,
    description: body,
    type: 'info',
    duration: quick.length ? QUICK_TOAST_MS : undefined,
    actions: [...quick, ...buildMailToastActions(settings.notificationInAppActions, event.path, latest?.uid)],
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
    if (inApp) await showBanner(event, messages, count);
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
    if (shown.length > 0) await showBanner(event, shown, shown.length);
  }
  if (push) {
    const alerted = pick(new Set(facts.filter((f) => passesPushAudience(f, push, identity)).map((f) => f.uid)));
    if (alerted.length > 0) await alertNewMail({ ...event, messages: alerted }, alerted.length);
  }
}
