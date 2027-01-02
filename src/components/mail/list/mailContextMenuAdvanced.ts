import { Ban, ShieldAlert, UserX, VolumeX, Volume2, Save, Search, Eye, SlidersHorizontal } from '@/components/ui/icons';
import type { ContextMenuItem } from '@/components/ui/ContextMenu';
import { activeSessionIndex } from '@/lib/accounts/switchAccount';
import { getAccountMailPath } from '@/lib/accountRouter';
import { folderSlug, getRegisteredFolder } from '@/lib/folders';
import { useAlertStore } from '@/stores/useAlertStore';
import { isMessageMuted } from '@/stores/useMutedThreadsStore';
import type { MailMessageMetadata } from '@/types';
import type { MailContextTarget, RunMailAction } from './mailContextMenuTypes';

function openInNewWindow(email: MailMessageMetadata): void {
  const folder = getRegisteredFolder(email.folderId);
  window.open(getAccountMailPath(activeSessionIndex(), folder ? folderSlug(folder) : 'inbox', email.id), '_blank');
}

async function confirmBlockDomain(domain: string, run: RunMailAction): Promise<void> {
  const ok = await useAlertStore.getState().showConfirm({
    title: `Block everyone at ${domain}?`,
    description: `New mail from every address at ${domain} will be handled as blocked mail. You can undo this in Settings > Mail > Junk.`,
    type: 'warning',
    confirmText: 'Block domain',
    cancelText: 'Cancel',
  });
  if (ok) run('block-domain');
}

export function buildSecurityAndAdvancedItems(
  { email, members }: MailContextTarget,
  run: RunMailAction,
  { readOnly = false }: { readOnly?: boolean } = {}
): ContextMenuItem[] {
  const sender = email.fromAddress;
  const domain = sender.includes('@') ? sender.slice(sender.lastIndexOf('@') + 1) : '';
  const inJunk = members.every((member) => getRegisteredFolder(member.folderId)?.special === 'Junk');
  const muted = isMessageMuted(email);

  // Reporting moves the mail, which a read-only shared mailbox doesn't allow.
  const reports: ContextMenuItem[] = readOnly
    ? []
    : [
        { label: 'Report junk', icon: Ban, iconColor: 'text-amber-500', disabled: inJunk, onClick: () => run('report-junk') },
        { label: 'Report phishing', icon: ShieldAlert, iconColor: 'text-rose-500', disabled: inJunk, onClick: () => run('report-phishing') },
      ];

  return [
    ...reports,
    {
      label: 'Block',
      icon: UserX,
      iconColor: 'text-rose-400',
      children: sender
        ? [
            { label: `Block ${sender}`, onClick: () => run('block-sender', { senderAddress: sender }) },
            { label: `Block everyone at ${domain}…`, disabled: !domain, onClick: () => void confirmBlockDomain(domain, run) },
            { divider: true, label: '' },
            { label: 'Never block sender', onClick: () => run('allow-sender', { senderAddress: sender }) },
          ]
        : [],
    },
    {
      label: muted ? 'Unmute conversation' : 'Mute conversation',
      icon: muted ? Volume2 : VolumeX,
      iconColor: muted ? 'text-emerald-500' : 'text-rose-400',
      onClick: () => run('mute-conversation'),
    },
    { divider: true, label: '' },

    { label: 'Save as .eml', icon: Save, iconColor: 'text-blue-400', onClick: () => run('export-eml') },
    {
      label: 'Find related',
      icon: Search,
      children: [
        { label: 'Messages in this conversation', onClick: () => run('find-conversation') },
        {
          label: `Messages from ${email.fromName || sender}`,
          disabled: !sender,
          onClick: () => run('find-from-sender', { senderAddress: sender }),
        },
      ],
    },
    {
      label: 'View',
      icon: Eye,
      children: [
        { label: 'Open in new window', onClick: () => openInNewWindow(email) },
        { label: 'Message headers & source', onClick: () => run('view-source') },
      ],
    },
    {
      label: 'Advanced actions',
      icon: SlidersHorizontal,
      children: [
        { label: 'Create task from email', onClick: () => run('create-task') },
        { label: 'Add to contacts', onClick: () => run('add-contact') },
      ],
    },
  ];
}
