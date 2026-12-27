'use client';

import React, { useMemo } from 'react';
import { useMailMetaStore } from '@/stores/useMailMetaStore';
import { categoryForKeyword } from '@/lib/categories';
import type { MailMessage, MailMessageMetadata } from '@/types';
import { MailTabTag } from './MailTabTag';
import { MailTag } from './MailTag';

/** Keywords on a message: locally applied categories plus the server's IMAP flags. */
function keywordsOf(email: MailMessageMetadata | MailMessage): string[] {
  const flags = (email as unknown as { flags?: unknown }).flags;
  return [...new Set([...(email.categoryKeywords ?? []), ...(Array.isArray(flags) ? flags.map(String) : [])])];
}

/** Coloured category pills for a message row. */
export function MailCategoryChips({ email, max = 2 }: { email: MailMessageMetadata | MailMessage; max?: number }) {
  const categories = useMailMetaStore((s) => s.categories);
  const matched = useMemo(
    () => keywordsOf(email).map((k) => categoryForKeyword(k, categories)).filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [email, categories]
  );
  if (matched.length === 0) return <MailTabTag email={email} />;

  return (
    <span className="flex items-center gap-1 shrink-0">
      <MailTabTag email={email} />
      {matched.slice(0, max).map((cat) => (
        <MailTag key={cat.id} label={cat.name} color={cat.color} />
      ))}
      {matched.length > max && <span className="text-[0.625rem] text-neutral-500">+{matched.length - max}</span>}
    </span>
  );
}
