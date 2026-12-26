'use client';

import React from 'react';
import { Activity } from '@/components/ui/icons';
import { SettingsCard } from '@/components/settings/ui';
import { useJobList } from '@/hooks/useEmailsQuery';
import type { ImapJobInfo } from '@/lib/api/handlers/jobs';
import { cn } from '@/lib/utils';

const STATUS_CLASS: Record<ImapJobInfo['status'], string> = {
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  processing: 'bg-accent/10 text-accent-fg dark:bg-accent/20 dark:text-accent-fg',
  running: 'bg-accent/10 text-accent-fg dark:bg-accent/20 dark:text-accent-fg',
  queued: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
  failed: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
};

/** The server's background job queue for this account (refreshed every 5 s). */
export function BackgroundJobsCard() {
  const { data: jobs, isLoading, isError } = useJobList(5);

  return (
    <SettingsCard title="Background jobs" icon={Activity} description="Long-running mailbox work queued on the server.">
      {isLoading ? (
        <div className="space-y-1.5" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="h-8 rounded bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-[0.6875rem] text-red-600 dark:text-red-400">Could not load the job list from the server.</p>
      ) : jobs && jobs.length > 0 ? (
        <div className="space-y-1.5">
          {jobs.map((job) => (
            <div key={job.id} className="flex items-center justify-between gap-2 p-2 rounded bg-neutral-50 dark:bg-elevated/40 text-[0.6875rem]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-neutral-600 dark:text-neutral-300 truncate">{job.type}</span>
                <span className="text-neutral-400 font-mono text-[0.625rem]">#{job.id.slice(0, 8)}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {job.error && <span className="text-red-500 truncate max-w-48" title={job.error}>{job.error}</span>}
                <span className={cn('px-1.5 py-0.5 rounded text-[0.625rem] font-semibold', STATUS_CLASS[job.status])}>
                  {job.status}
                </span>
                <span className="text-[0.625rem] text-neutral-400">{new Date(job.createdAt).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[0.6875rem] text-neutral-400">No background jobs right now.</p>
      )}
    </SettingsCard>
  );
}
