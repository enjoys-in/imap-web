import React from 'react';
import { Bookmark20Filled } from '@fluentui/react-icons';
import { isImportant } from '@/lib/important';
import type { MailMessage, MailMessageMetadata } from '@/types';

export function ImportantMark({ email }: { email: MailMessageMetadata | MailMessage }) {
  if (!isImportant(email)) return null;
  return (
    <span title="Important" className="inline-flex">
      <Bookmark20Filled aria-label="Important" className="w-3.5 h-3.5 text-amber-500" />
    </span>
  );
}
