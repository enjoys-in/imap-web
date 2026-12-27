import React from 'react';
import { Folder20Filled } from '@fluentui/react-icons';

/** A tag on a message: its colour in the icon and a soft tint, the label in the text colour so it always reads. */
export function MailTag({ label, color, title }: { label: string; color: string; title?: string }) {
  return (
    <span
      data-ui="mail-tag"
      title={title ?? label}
      style={{ '--tag': color } as React.CSSProperties}
      className="inline-flex items-center gap-1 h-[1.1875rem] px-1.5 max-w-32 shrink-0 text-[0.6875rem] font-semibold"
    >
      <Folder20Filled aria-hidden className="w-3 h-3 shrink-0" />
      <span className="truncate">{label}</span>
    </span>
  );
}
