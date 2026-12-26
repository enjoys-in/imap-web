import { findRegisteredSpecialFolder, getRegisteredFolder } from '@/lib/folders';
import { useJunkFilterStore } from '@/stores/useJunkFilterStore';
import { useMailStore } from '@/stores/useMailStore';
import { useSenderScreenerStore } from '@/stores/useSenderScreenerStore';
import type { MailMessage, MailMessageMetadata } from '@/types';

/**
 * "Block sender" / "Allow sender" from the message menus: update the
 * Blocked / Safe senders lists (Settings > Mail > Junk) and move the open
 * message accordingly. Returns a sentence for the confirmation toast, or
 * null when there is no usable address.
 */

type Message = MailMessage | MailMessageMetadata | null | undefined;

export function blockSender(address: string | undefined, message?: Message): string | null {
  const junk = useJunkFilterStore.getState();
  if (!address || !junk.addBlocked(address)) return null;
  useSenderScreenerStore.getState().resolve(address);
  if (!message) return `${address} was added to Blocked senders.`;

  const mail = useMailStore.getState();
  if (junk.blockedAction === 'delete') {
    mail.deleteEmail(message.id, message.folderId);
    return `${address} was blocked and the message moved to Deleted Items.`;
  }
  const junkFolder = findRegisteredSpecialFolder('Junk', message.accountId || mail.selectedAccountId);
  if (junkFolder && message.folderId !== junkFolder.id) {
    mail.moveEmailToFolder(message.id, junkFolder.id, message.folderId);
    return `${address} was blocked and the message moved to ${junkFolder.displayName}.`;
  }
  return `${address} was added to Blocked senders.`;
}

export function blockDomain(address: string, message?: Message): string | null {
  const at = address.lastIndexOf('@');
  return at < 0 ? null : blockSender(`@${address.slice(at + 1)}`, message);
}

export function allowSender(address: string | undefined, message?: Message): string | null {
  if (!address || !useJunkFilterStore.getState().addSafe(address)) return null;
  useSenderScreenerStore.getState().resolve(address);
  const mail = useMailStore.getState();
  const inJunk = message && getRegisteredFolder(message.folderId)?.special === 'Junk';
  const inbox = findRegisteredSpecialFolder('Inbox', message?.accountId || mail.selectedAccountId);
  if (message && inJunk && inbox) {
    mail.moveEmailToFolder(message.id, inbox.id, message.folderId);
    return `${address} is now a safe sender and the message moved to ${inbox.displayName}.`;
  }
  return `${address} was added to Safe senders.`;
}
