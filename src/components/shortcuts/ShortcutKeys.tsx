'use client';

import React from 'react';
import { formatBinding } from '@/lib/shortcuts';
import { cn } from '@/lib/utils';

const KBD_CLASS =
  'min-w-[1.5rem] px-1.5 py-0.5 text-[0.6875rem] font-mono font-bold text-center bg-white dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded border border-neutral-300 dark:border-neutral-600 shadow-2xs';

interface ShortcutKeysProps {
  binding: string;
  className?: string;
}

/** Key caps for one binding: `Shift+R` → [Shift][R], `g i` → [G] then [I]. */
export function ShortcutKeys({ binding, className }: ShortcutKeysProps) {
  const strokes = formatBinding(binding);
  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      {strokes.map((caps, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="text-[0.625rem] text-neutral-400">then</span>}
          {caps.map((cap, j) => (
            <kbd key={j} className={KBD_CLASS}>
              {cap}
            </kbd>
          ))}
        </React.Fragment>
      ))}
    </span>
  );
}

interface ShortcutKeyListProps {
  bindings: readonly string[];
  emptyLabel?: string;
}

/** All bindings of an action separated by "or"; a muted label when there are none. */
export function ShortcutKeyList({ bindings, emptyLabel = 'Not set' }: ShortcutKeyListProps) {
  if (bindings.length === 0) return <span className="text-[0.6875rem] italic text-neutral-400">{emptyLabel}</span>;
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
      {bindings.map((binding, i) => (
        <React.Fragment key={binding}>
          {i > 0 && <span className="text-[0.625rem] text-neutral-400">or</span>}
          <ShortcutKeys binding={binding} />
        </React.Fragment>
      ))}
    </span>
  );
}
