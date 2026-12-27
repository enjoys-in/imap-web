'use client';

import React, { useMemo } from 'react';
import { getRegisteredFolder } from '@/lib/folders';
import { tagForTab } from '@/lib/inboxTabs';
import { classifyEmail } from '@/lib/mailClassifier';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { MailTag } from './MailTag';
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

  return <MailTag label={tag.label} color={tag.color} title={`Shown in the ${tag.label} tab`} />;
}
