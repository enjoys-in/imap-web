'use client';

import React, { useState } from 'react';
import { Archive, ArchiveRestore, Inbox, Loader2, MailX, Newspaper, Search } from '@/components/ui/icons';
import { formatDistanceToNow } from 'date-fns';
import { useMailStore, useToastStore } from '@/stores';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { useMailToolsStore } from '@/stores/useMailToolsStore';
import { useMailRulesStore } from '@/stores/useMailRulesStore';
import { addSenderRule, findSenderRule, removeSenderRule } from '@/lib/mailFilters/senderRules';
import { openUnsubscribe, resolveUnsubscribe, type NewsletterSender } from '@/lib/newsletters';
import { MailListSkeleton } from '../list/MailListSkeleton';
import { useNewsletterSenders } from './useNewsletterSenders';
import { ToolsEmptyState, ToolsRow, TOOL_BUTTON, TOOL_BUTTON_PRIMARY } from './ToolsPrimitives';

const ago = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true });

/** Newsletter senders with volume and engagement; unsubscribe, show, or move back to Primary. */
export function NewslettersView() {
  const { senders, isLoading } = useNewsletterSenders();
  const setSenderCategory = useInboxWorkflowStore((s) => s.setSenderCategory);
  const setSearchQuery = useMailStore((s) => s.setSearchQuery);
  const close = useMailToolsStore((s) => s.close);
  const addToast = useToastStore((s) => s.addToast);
  const [busy, setBusy] = useState<string | null>(null);
  // Re-render when rules change so the Auto-archive state stays current.
  useMailRulesStore((s) => s.rules);

  const toggleAutoArchive = (sender: NewsletterSender) => {
    const rule = findSenderRule(sender.address);
    if (rule?.actions.some((a) => a.type === 'archive')) {
      removeSenderRule(rule.id);
      addToast({ title: 'Auto-archive off', description: `New mail from ${sender.name} stays in the Inbox.`, type: 'info' });
    } else {
      addSenderRule(sender.address, 'archive');
      addToast({ title: 'Auto-archive on', description: `New mail from ${sender.name} skips the Inbox. Edit it in Settings → Rules.`, type: 'success' });
    }
  };

  const unsubscribe = async (sender: NewsletterSender) => {
    setBusy(sender.address);
    const info = await resolveUnsubscribe(sender.latest);
    setBusy(null);
    if (!info) {
      addToast({ title: 'No unsubscribe link found', description: `${sender.name} doesn't offer one in its latest email.`, type: 'warning' });
      return;
    }
    openUnsubscribe(info);
    addToast({ title: 'Unsubscribe opened', description: `Finish on ${sender.name}'s page if it asks you to confirm.`, type: 'success' });
  };

  if (isLoading && senders.length === 0) return <MailListSkeleton rows={5} />;
  if (senders.length === 0) {
    return <ToolsEmptyState icon={Newspaper} title="No newsletters found" hint="Mailing lists and newsletters in your synced folders will be listed here." />;
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
        {senders.length} senders · from mail synced to this device
      </p>
      {senders.map((sender) => (
        <ToolsRow
          key={sender.address}
          title={sender.name}
          subtitle={sender.address}
          meta={
            <>
              <span>{sender.count} emails · ~{sender.perWeek}/week</span>
              <span>Last received {ago(sender.lastReceived)}</span>
              <span>{sender.lastOpened ? `Last read ${ago(sender.lastOpened)}` : 'Never read'}</span>
              {sender.unreadCount > 0 && <span>{sender.unreadCount} unread</span>}
            </>
          }
          actions={
            <>
              <button
                type="button"
                className={TOOL_BUTTON}
                title="Show this sender's emails"
                onClick={() => {
                  setSearchQuery(`from:${sender.address}`);
                  close();
                }}
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                className={TOOL_BUTTON}
                title={findSenderRule(sender.address) ? 'Stop auto-archiving' : 'Auto-archive new mail from this sender'}
                onClick={() => toggleAutoArchive(sender)}
              >
                {findSenderRule(sender.address) ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                className={TOOL_BUTTON}
                title="Treat as a person (Primary)"
                onClick={() => setSenderCategory(sender.address, 'primary')}
              >
                <Inbox className="w-3.5 h-3.5" />
              </button>
              <button type="button" className={TOOL_BUTTON_PRIMARY} disabled={busy === sender.address} onClick={() => void unsubscribe(sender)}>
                {busy === sender.address ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MailX className="w-3.5 h-3.5" />}
                <span>Unsubscribe</span>
              </button>
            </>
          }
        />
      ))}
    </div>
  );
}
