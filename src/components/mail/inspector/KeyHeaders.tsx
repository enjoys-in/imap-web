'use client';

import React from 'react';
import type { KeyHeader } from '@/lib/headerInspector';

export function KeyHeaders({ headers }: { headers: KeyHeader[] }) {
  if (headers.length === 0) return null;
  return (
    <section>
      <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-neutral-500 mb-2">Key headers</h3>
      <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1 text-xs">
        {headers.map((h) => (
          <React.Fragment key={h.label}>
            <dt className="text-neutral-500 truncate">{h.label}</dt>
            <dd className="text-neutral-800 dark:text-neutral-200 break-all font-mono text-[0.6875rem]">{h.value}</dd>
          </React.Fragment>
        ))}
      </dl>
    </section>
  );
}
