import { useMailStore, useRightAppsStore, useToastStore, type ToastItem } from '@/stores';
import { useContactsStore } from '@/stores/useContactsStore';
import { conversationKeysOf, isMessageMuted, useMutedThreadsStore } from '@/stores/useMutedThreadsStore';
import { pushCardDavContact } from '@/lib/api/handlers/contacts';
import { findConversationMembers } from '@/lib/conversations';
import { downloadMessageAsEml } from '@/lib/emlExport';
import { localDateStamp } from '@/lib/export/download';
import { getRegisteredFolder } from '@/lib/folders';
import type { MailMessageMetadata, SpecialFolder } from '@/types';
import { getSpecialFolder } from './mailActionFolders';
import { undoMove } from './mailActionUndo';
import { moveWithUndo } from './mailActionBulk';

/** Folders a muted conversation is not archived out of. */
const KEEP_IN_PLACE: SpecialFolder[] = ['Sent', 'Drafts', 'Trash', 'Junk', 'Archive'];

const toast = (item: Omit<ToastItem, 'id'>) => useToastStore.getState().addToast(item);

function mutedThreadFor(email: MailMessageMetadata) {
  const keys = conversationKeysOf(email);
  return useMutedThreadsStore.getState().threads.find((t) => t.keys.some((k) => keys.includes(k)));
}

/** Mutes the conversation (new replies stay silent) and archives its loaded messages; unmutes if already muted. */
export function toggleConversationMute(email: MailMessageMetadata): void {
  const muted = useMutedThreadsStore.getState();
  if (isMessageMuted(email)) {
    const thread = mutedThreadFor(email);
    if (thread) muted.unmute(thread.id);
    toast({ title: 'Conversation unmuted', description: `New replies to “${email.subject || '(No subject)'}” will notify you again.`, type: 'info' });
    return;
  }

  const members = findConversationMembers(email as MailMessageMetadata, useMailStore.getState().localEmails);
  if (members.flatMap(conversationKeysOf).length === 0) {
    toast({ title: 'Cannot mute', description: 'This message carries no Message-ID or thread headers to recognise replies by.', type: 'warning' });
    return;
  }
  muted.mute(members);
  const thread = mutedThreadFor(email);

  const archive = getSpecialFolder('Archive');
  const movable = archive
    ? members.filter((m) => !KEEP_IN_PLACE.includes(getRegisteredFolder(m.folderId)?.special ?? 'Custom'))
    : [];
  const store = useMailStore.getState();
  movable.forEach((m) => store.moveEmailToFolder(m.id, archive!.id));

  toast({
    title: 'Conversation muted',
    description: movable.length
      ? `${movable.length} message${movable.length === 1 ? '' : 's'} archived. New replies will skip the inbox and stay silent.`
      : 'New replies will skip the inbox and stay silent.',
    type: 'info',
    duration: 8000,
    actions: [
      {
        label: 'Undo',
        variant: 'primary',
        onClick: () => {
          if (thread) useMutedThreadsStore.getState().unmute(thread.id);
          if (movable.length && archive) void undoMove({ rows: movable, target: archive.id });
        },
      },
    ],
  });
}

const openPeople = { label: 'Open People', onClick: () => window.location.assign('/people') };

/** Saves the sender to People, syncing to the CalDev address book when it is connected. */
export async function saveSenderToContacts(email: MailMessageMetadata): Promise<void> {
  const address = email.fromAddress?.trim().toLowerCase();
  if (!address) {
    toast({ title: 'No sender address', description: 'This message has no From address to save.', type: 'warning' });
    return;
  }
  const contacts = useContactsStore.getState();
  const existing = contacts.contacts.find((c) => c.email.toLowerCase() === address);
  if (existing) {
    toast({ title: 'Already in contacts', description: `${existing.name || address} is already in People.`, type: 'info', actions: [openPeople] });
    return;
  }

  const name = email.fromName && email.fromName !== email.fromAddress ? email.fromName : address.split('@')[0];
  const created = contacts.addContact({ name, email: address, groups: [], source: 'local' });
  const serverId = await pushCardDavContact(created).catch(() => null);
  if (serverId) {
    const store = useContactsStore.getState();
    store.deleteContact(created.id);
    store.importContacts([{ ...created, id: serverId, source: 'carddav' }]);
  }
  toast({
    title: 'Contact saved',
    description: serverId ? `${name} saved and synced to CalDev.` : `${name} saved to your local address book.`,
    type: 'success',
    actions: [openPeople],
  });
}

/** Adds a To-Do due tomorrow (local date, YYYY-MM-DD) and opens the To-Do panel. */
export function createTaskFromEmail(email: MailMessageMetadata | null): void {
  const title = email ? `Email: ${email.subject || '(No subject)'}${email.fromName ? ` — ${email.fromName}` : ''}` : 'Email task';
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dueDate = localDateStamp(tomorrow);
  const apps = useRightAppsStore.getState();
  apps.addTodo(title, dueDate);
  if (apps.activeApp !== 'todo') apps.toggleApp('todo');
  toast({ title: 'Task created', description: `“${title}” is due ${tomorrow.toLocaleDateString()}.`, type: 'success' });
}

/** Downloads the message as .eml: the original source, attachments included. */
export async function exportMessageAsEml(email: MailMessageMetadata): Promise<void> {
  try {
    const { incomplete } = await downloadMessageAsEml(email);
    const subject = `“${email.subject || '(No subject)'}”`;
    toast(
      incomplete
        ? { title: 'Saved as EML, incomplete', description: `${subject} downloaded without some of its content or attachments.`, type: 'warning' }
        : { title: 'Saved as EML', description: `${subject} downloaded.`, type: 'success' }
    );
  } catch (err) {
    toast({ title: 'Export failed', description: err instanceof Error ? err.message : 'Could not load the message body.', type: 'error' });
  }
}

/** Archives every loaded message from this sender in the same folder (confirm for 20+, with Undo). */
export function archiveAllFromSender(email: MailMessageMetadata): void {
  const archive = getSpecialFolder('Archive');
  if (!archive) {
    toast({ title: 'No Archive folder', description: 'This mailbox does not have an archive folder.', type: 'warning' });
    return;
  }
  const sender = email.fromAddress.toLowerCase();
  const ids = useMailStore
    .getState()
    .localEmails.filter((m) => m.folderId === email.folderId && m.fromAddress?.toLowerCase() === sender)
    .map((m) => m.id);
  void moveWithUndo(
    { ids: ids.length ? ids : [email.id], fromSelection: false, known: email },
    { folderId: archive.id, folderName: archive.displayName, verb: 'Archive', toastTitle: `Archived mail from ${email.fromAddress}` }
  );
}
