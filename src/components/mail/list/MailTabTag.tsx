'use client';

import React, { useMemo } from 'react';
import { getRegisteredFolder } from '@/lib/folders';
import { tagForTab } from '@/lib/inboxTabs';
import { classifyEmail } from '@/lib/mailClassifier';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import type { MailMessage, MailMessageMetadata, SpecialFolder } from '@/types';

const UNTAGGED_FOLDERS: ReadonlySet<SpecialFolder> = new Set<SpecialFolder>(['Sent', 'Drafts', 'Junk', 'Trash']);

export function MailTabTag({ email }: { email: MailMessageMetadata | MailMessage }) {
  const showTags = useInboxWorkflowStore((s) => s.showTags);
  const splitTab = useInboxWorkflowStore((s) => s.splitTab);
  const customTabs = useInboxWorkflowStore((s) => s.customTabs);
  const rules = useInboxWorkflowStore((s) => s.senderOverrides);
  const tab = useMemo(() => classifyEmail(email, rules), [email, rules]);

  const special = getRegisteredFolder(email.folderId)?.special;
  if (!showTags || tab === 'primary' || tab === splitTab || (special && UNTAGGED_FOLDERS.has(special))) return null;
  const tag = tagForTab(tab, customTabs);
  if (!tag) return null;

  return (
    <span
      data-ui="mail-tab-tag"
      title={`Shown in the ${tag.label} tab`}
      className="text-[0.625rem] leading-4 px-1.5 rounded-full font-medium truncate max-w-24 shrink-0"
      style={{
        backgroundColor: `color-mix(in srgb, ${tag.color} 16%, transparent)`,
        color: `color-mix(in srgb, ${tag.color} 70%, currentColor)`,
      }}
    >
      {tag.label}
    </span>
  );
}
