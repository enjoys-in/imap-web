import {
  CornerUpLeft, ReplyAll, CornerUpRight, Trash2, Archive,
  Bookmark, FolderInput, Copy, Layers, Mail, MailOpen, Pin, Tag, Flag, Clock,
  Sliders, Settings, CalendarPlus, KeyRound,
} from '@/components/ui/icons';
import type { ContextMenuItem } from '@/components/ui/ContextMenu';
import { findRegisteredSpecialFolder, listRegisteredFolders } from '@/lib/folders';
import { addInviteToCalendar, copyCodeFrom, inviteAttachment, mayHaveCode } from '@/lib/quickActions';
import { useQuickEventStore } from '@/stores/useQuickEventStore';
import type { MailMessageMetadata } from '@/types';
import { SNOOZE_PRESETS } from '@/lib/snooze';
import { isImportant } from '@/lib/important';
import { archiveAllFromSender } from '@/hooks/mailActionMessageTools';
import { alwaysArchiveSender, forwardRuleFor, openRuleEditor, ruleFromMessage } from '@/lib/mailFilters/ruleSeed';
import type { MailContextTarget, RunMailAction } from './mailContextMenuTypes';
import { buildSecurityAndAdvancedItems } from './mailContextMenuAdvanced';
import { buildCategoryItems } from './mailContextMenuCategories';
import { buildTabItems } from './mailContextMenuTabs';
import { isReadOnlyFolder } from '@/lib/sharedAccess';

export * from './mailContextMenuTypes';

const FLAG_DUE_LABELS = ['Today', 'Tomorrow', 'This week', 'Next week', 'No date'] as const;

export function buildDestinationItems(
  { email, members }: MailContextTarget,
  action: 'move-to' | 'copy-to',
  run: RunMailAction
): ContextMenuItem[] {
  return listRegisteredFolders(email.accountId)
    .filter((folder) => members.some((member) => member.folderId !== folder.id))
    // Nothing goes into a folder shared read only.
    .filter((folder) => !isReadOnlyFolder(folder))
    .sort((a, b) => a.sortRank - b.sortRank || a.displayName.localeCompare(b.displayName))
    .map((folder) => ({
      label: folder.displayName,
      onClick: () => run(action, { folderId: folder.id, folderName: folder.displayName }),
    }));
}

function quickItems(email: MailMessageMetadata): ContextMenuItem[] {
  const items: ContextMenuItem[] = [];
  if (mayHaveCode(email)) {
    items.push({
      label: 'Copy verification code',
      icon: KeyRound,
      iconColor: 'text-accent-fg',
      onClick: () => void copyCodeFrom(email),
    });
  }
  items.push(
    inviteAttachment(email)
      ? { label: 'Add invitation to calendar', icon: CalendarPlus, iconColor: 'text-accent-fg', onClick: () => void addInviteToCalendar(email) }
      : { label: 'Create event…', icon: CalendarPlus, onClick: () => useQuickEventStore.getState().open(email) }
  );
  return items;
}

/** Drops dividers that would start or end the menu or sit next to each other. */
function tidyDividers(items: ContextMenuItem[]): ContextMenuItem[] {
  const out: ContextMenuItem[] = [];
  for (const item of items) {
    if (item.divider && (out.length === 0 || out[out.length - 1].divider)) continue;
    out.push(item);
  }
  while (out.length && out[out.length - 1].divider) out.pop();
  return out;
}

/** The menu for mail in a read-only shared mailbox: no action that changes it. */
function readOnlyItems(target: MailContextTarget, run: RunMailAction): ContextMenuItem[] {
  const { email, members } = target;
  const allRead = members.every((member) => member.isRead);
  return tidyDividers([
    { label: 'Read-only shared mailbox', heading: true },
    { label: 'Reply', icon: CornerUpLeft, iconColor: 'text-purple-400', onClick: () => run('reply') },
    { label: 'Reply all', icon: ReplyAll, iconColor: 'text-purple-400', onClick: () => run('reply-all') },
    { label: 'Forward', icon: CornerUpRight, iconColor: 'text-cyan-400', onClick: () => run('forward') },
    ...quickItems(email),
    { divider: true, label: '' },
    { label: 'Copy', icon: Copy, iconColor: 'text-blue-500', children: buildDestinationItems(target, 'copy-to', run) },
    {
      label: allRead ? 'Mark as unread' : 'Mark as read',
      icon: allRead ? Mail : MailOpen,
      onClick: () => run(allRead ? 'mark-unread' : 'mark-read'),
    },
    { divider: true, label: '' },
    ...buildSecurityAndAdvancedItems(target, run, { readOnly: true }),
  ]);
}

export function buildMailContextMenuItems(target: MailContextTarget, run: RunMailAction): ContextMenuItem[] {
  if (target.members.some((member) => isReadOnlyFolder(member.folderId))) return readOnlyItems(target, run);
  const { email, members } = target;
  const allRead = members.every((member) => member.isRead);
  const allPinned = members.every((member) => member.isPinned);
  const archive = findRegisteredSpecialFolder('Archive', email.accountId || undefined);
  const isArchived = !archive || members.every((member) => member.folderId === archive.id);
  const sender = email.fromAddress;

  return [
    ...(members.length > 1 ? [{ label: `${members.length} messages`, heading: true }] : []),
    { label: 'Reply', icon: CornerUpLeft, iconColor: 'text-purple-400', onClick: () => run('reply') },
    { label: 'Reply all', icon: ReplyAll, iconColor: 'text-purple-400', onClick: () => run('reply-all') },
    { label: 'Forward', icon: CornerUpRight, iconColor: 'text-cyan-400', onClick: () => run('forward') },
    ...quickItems(email),
    { divider: true, label: '' },

    { label: 'Delete', icon: Trash2, destructive: true, onClick: () => run('delete') },
    { label: 'Archive', icon: Archive, iconColor: 'text-emerald-500', disabled: isArchived, onClick: () => run('archive') },
    { label: 'Move', icon: FolderInput, iconColor: 'text-blue-500', children: buildDestinationItems(target, 'move-to', run) },
    { label: 'Copy', icon: Copy, iconColor: 'text-blue-500', children: buildDestinationItems(target, 'copy-to', run) },
    { divider: true, label: '' },

    {
      label: allRead ? 'Mark as unread' : 'Mark as read',
      icon: allRead ? Mail : MailOpen,
      onClick: () => run(allRead ? 'mark-unread' : 'mark-read'),
    },
    { label: allPinned ? 'Unpin' : 'Pin', icon: Pin, iconColor: 'text-accent-fg', onClick: () => run('toggle-pin') },
    {
      label: members.every(isImportant) ? 'Mark as not important' : 'Mark as important',
      icon: Bookmark,
      iconColor: 'text-amber-500',
      onClick: () => run('toggle-important'),
    },
    { label: 'Categorize', icon: Tag, children: buildCategoryItems(email, run) },
    { label: 'Show in tab', icon: Layers, disabled: !sender, children: buildTabItems(email) },
    {
      label: 'Flag',
      icon: Flag,
      iconColor: 'text-rose-500',
      children: [
        ...FLAG_DUE_LABELS.map((label) => ({ label, onClick: () => run('set-flag-due', { dueDateLabel: label }) })),
        { divider: true, label: '' },
        {
          label: 'Clear flag',
          disabled: !members.some((member) => member.isFlagged),
          onClick: () => run('set-flag-due', { dueDateLabel: 'Clear flag' }),
        },
      ],
    },
    {
      label: 'Snooze',
      icon: Clock,
      children: SNOOZE_PRESETS.map((preset) => ({
        label: preset.label,
        onClick: () => run('snooze', { snoozeUntil: preset.id }),
      })),
    },
    {
      label: 'Rules',
      icon: Sliders,
      children: [
        { label: 'Create rule from this message…', onClick: () => openRuleEditor(ruleFromMessage(email)) },
        { label: `Always archive mail from ${sender}`, disabled: !sender, onClick: () => alwaysArchiveSender(sender) },
        { label: `Forward mail from ${sender}…`, disabled: !sender, onClick: () => openRuleEditor(forwardRuleFor(email)) },
        { divider: true, label: '' },
        { label: `Archive all from ${sender} now`, disabled: !sender || isArchived, onClick: () => archiveAllFromSender(email) },
        { label: 'Manage rules…', onClick: () => window.location.assign('/settings/mail/rules') },
      ],
    },
    { label: 'Set quick actions', icon: Settings, onClick: () => window.location.assign('/settings/mail/customize-actions') },
    { divider: true, label: '' },

    ...buildSecurityAndAdvancedItems(target, run),
  ];
}
