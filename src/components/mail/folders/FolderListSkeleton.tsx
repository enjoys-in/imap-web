import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const WIDTHS = ['62%', '48%', '55%', '40%', '58%', '45%', '50%'];

/** Folder tree placeholder while the account's folders load. */
export function FolderListSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div role="status" aria-label="Loading folders" className={compact ? 'space-y-2 py-1' : 'space-y-1 mt-1 pl-2'}>
      {WIDTHS.map((width, i) => (
        <div key={i} className={cn('flex items-center gap-2.5 h-7', compact ? 'justify-center' : 'px-2')}>
          <Skeleton className="w-4 h-4 rounded shrink-0" />
          {!compact && <Skeleton className="h-3" style={{ width }} />}
        </div>
      ))}
      <span className="sr-only">Loading folders…</span>
    </div>
  );
}
