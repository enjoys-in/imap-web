'use client';

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { cn } from '@/lib/utils';

interface MailListSkeletonProps {
  /** Number of placeholder rows. */
  rows?: number;
  /** One-line rows, matching the wide (table-like) list layout. */
  isWideLayout?: boolean;
  className?: string;
}

/** Placeholder rows that follow the user's density, avatar and preview-line settings. */
export function MailListSkeleton({ rows = 8, isWideLayout = false, className }: MailListSkeletonProps) {
  const isCompact = useGeneralSettingsStore((s) => s.density === 'compact');
  const showAvatars = useGeneralSettingsStore((s) => s.showAvatars ?? true);
  const previewLines = useGeneralSettingsStore((s) => s.previewLines ?? 1);

  return (
    <div role="status" aria-label="Loading messages" className={cn('divide-y divide-neutral-200 dark:divide-neutral-800', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={cn('flex gap-2.5', isCompact ? 'px-2.5 py-2' : 'px-3 py-3', isWideLayout ? 'items-center' : 'items-start')}
          // Fade lower rows so the placeholder reads as "more coming", not a full page.
          style={{ opacity: Math.max(0.35, 1 - i * 0.08) }}
        >
          <Skeleton className="w-3.5 h-3.5 rounded shrink-0 mt-0.5" />
          {showAvatars && <Skeleton className={cn('rounded-full shrink-0', isCompact ? 'w-6 h-6' : 'w-8 h-8')} />}
          {isWideLayout ? (
            <div className="flex-1 flex items-center gap-3 min-w-0">
              <Skeleton className="h-3.5 w-32 shrink-0" />
              <Skeleton className="h-3.5 flex-1" style={{ maxWidth: `${70 - (i % 3) * 12}%` }} />
              <Skeleton className="h-3 w-12 shrink-0 ml-auto" />
            </div>
          ) : (
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-3.5" style={{ width: `${40 + (i % 4) * 8}%` }} />
                <Skeleton className="h-3 w-10 shrink-0" />
              </div>
              <Skeleton className="h-3" style={{ width: `${65 + (i % 3) * 10}%` }} />
              {Array.from({ length: previewLines }).map((__, line) => (
                <Skeleton key={line} className="h-2.5" style={{ width: line === previewLines - 1 ? '55%' : '92%' }} />
              ))}
            </div>
          )}
        </div>
      ))}
      <span className="sr-only">Loading messages…</span>
    </div>
  );
}
