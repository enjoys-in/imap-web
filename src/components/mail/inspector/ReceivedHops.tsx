'use client';

import React from 'react';
import { formatDelay, type ReceivedHop } from '@/lib/headerInspector';
import { cn } from '@/lib/utils';

const SLOW_HOP_MS = 5 * 60 * 1000;

export function ReceivedHops({ hops }: { hops: ReceivedHop[] }) {
  if (hops.length === 0) {
    return <p className="text-xs text-neutral-500">No Received headers — the message did not record its relay path.</p>;
  }
  return (
    <section>
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-2">Delivery path ({hops.length} hops)</h3>
      <ol className="space-y-1.5">
        {hops.map((hop) => (
          <li key={hop.index} className="flex gap-2.5 text-xs" title={hop.raw}>
            <span className="w-5 h-5 shrink-0 rounded-full bg-[#0078d4]/10 text-[#0078d4] dark:text-blue-300 flex items-center justify-center text-[10px] font-bold">
              {hop.index}
            </span>
            <div className="flex-1 min-w-0">
              <div className="truncate text-neutral-800 dark:text-neutral-200">
                <span className="text-neutral-500">from</span> {hop.from ?? 'unknown'} <span className="text-neutral-500">by</span> {hop.by ?? 'unknown'}
                {hop.protocol && <span className="text-neutral-500"> · {hop.protocol}</span>}
              </div>
              <div className="text-[11px] text-neutral-500">{hop.date ? hop.date.toLocaleString() : 'No timestamp'}</div>
            </div>
            <span
              className={cn(
                'shrink-0 self-start px-1.5 py-0.5 rounded text-[10px] font-medium tabular-nums',
                hop.delayMs !== null && hop.delayMs > SLOW_HOP_MS
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                  : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
              )}
              title="Delay since the previous hop"
            >
              {hop.index === 1 ? 'origin' : `+${formatDelay(hop.delayMs)}`}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
