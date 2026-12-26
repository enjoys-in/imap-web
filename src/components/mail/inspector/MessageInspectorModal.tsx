'use client';

import React, { useEffect, useState } from 'react';
import { FileCode2, RefreshCw, X } from '@/components/ui/icons';
import { useMessageInspectorStore } from '@/stores/useMessageInspectorStore';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useMessageHeaders } from './useMessageHeaders';
import { AuthVerdicts } from './AuthVerdicts';
import { ReceivedHops } from './ReceivedHops';
import { KeyHeaders } from './KeyHeaders';
import { RawSource } from './RawSource';
import { MessageSourceView } from './MessageSourceView';
import { useMessageSource } from './useMessageSource';

type InspectorTab = 'overview' | 'raw' | 'source';

const TAB_LABELS: Record<InspectorTab, string> = { overview: 'Overview', raw: 'Raw headers', source: 'Source' };

function InspectorSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading headers">
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-4" style={{ width: `${90 - i * 10}%` }} />
        ))}
      </div>
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-8" />
        ))}
      </div>
    </div>
  );
}

/** Global "Message headers & source" dialog. Mount once; open with openMessageInspector(). */
export function MessageInspectorModal() {
  const target = useMessageInspectorStore((s) => s.target);
  const close = useMessageInspectorStore((s) => s.close);
  const { raw, loading, error, report, reload } = useMessageHeaders(target);
  const [tab, setTab] = useState<InspectorTab>('overview');
  // Lazy: the full message is fetched the first time the Source tab is shown.
  const source = useMessageSource(target, tab === 'source');
  const reloadAll = () => {
    reload();
    if (tab === 'source') source.reload();
  };

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, close]);

  if (!target) return null;

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/40 p-4" onMouseDown={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Message headers and source"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white dark:bg-[#1f1f1f] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-2xl text-neutral-900 dark:text-neutral-100 animate-in fade-in zoom-in-95 duration-150"
      >
        <header className="flex items-start gap-3 px-4 pt-4 pb-3 border-b border-neutral-200 dark:border-neutral-800">
          <FileCode2 className="w-5 h-5 text-[#0078d4] shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold">Message headers &amp; source</h2>
            <p className="text-xs text-neutral-500 truncate">
              {target.subject || '(No subject)'} · {target.fromName || target.fromAddress}
            </p>
          </div>
          <button type="button" onClick={reloadAll} disabled={loading} title="Reload" className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer disabled:opacity-40">
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
          <button type="button" onClick={close} title="Close" className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </header>

        <nav className="flex gap-1 px-4 pt-2 border-b border-neutral-200 dark:border-neutral-800 text-xs">
          {(Object.keys(TAB_LABELS) as InspectorTab[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'px-3 py-1.5 -mb-px border-b-2 cursor-pointer',
                tab === id ? 'border-[#0078d4] text-[#0078d4] font-semibold' : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              )}
            >
              {TAB_LABELS[id]}
              {id === 'raw' && report ? ` (${report.fields.length})` : ''}
            </button>
          ))}
        </nav>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col gap-5">
          {tab === 'source' && (
            <MessageSourceView {...source} onRetry={source.reload} subject={target.subject} />
          )}
          {tab !== 'source' && loading && <InspectorSkeleton />}
          {tab !== 'source' && !loading && error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button type="button" onClick={reload} className="px-2 py-1 rounded bg-red-600 text-white font-semibold cursor-pointer">
                Retry
              </button>
            </div>
          )}
          {!loading && report && tab === 'overview' && (
            <>
              <AuthVerdicts checks={report.auth} server={report.authServer} />
              <KeyHeaders headers={report.keyHeaders} />
              <ReceivedHops hops={report.hops} />
            </>
          )}
          {!loading && raw && tab === 'raw' && <RawSource raw={raw} subject={target.subject} />}
        </div>
      </div>
    </div>
  );
}
