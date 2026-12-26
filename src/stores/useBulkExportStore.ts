'use client';

import { create } from 'zustand';
import { useToastStore } from './useToastStore';
import {
  ExportCancelledError,
  runBulkExport,
  sourceLabel,
  type ExportFormat,
  type ExportProgress,
  type ExportSource,
} from '@/lib/export';

export interface BulkExportJob extends ExportProgress {
  label: string;
  format: ExportFormat;
}

interface BulkExportState {
  job: BulkExportJob | null;
  controller: AbortController | null;
  start: (source: ExportSource, format: ExportFormat) => Promise<void>;
  cancel: () => void;
}

/** One bulk export (.mbox / .zip of .eml) at a time, with progress and cancel. */
export const useBulkExportStore = create<BulkExportState>((set, get) => ({
  job: null,
  controller: null,

  start: async (source, format) => {
    const toast = useToastStore.getState().addToast;
    if (get().job) {
      toast({ title: 'Export already running', description: 'Wait for it to finish or cancel it first.', type: 'warning' });
      return;
    }
    const label = sourceLabel(source);
    const controller = new AbortController();
    set({ controller, job: { label, format, phase: 'listing', done: 0, total: 0 } });

    try {
      const outcome = await runBulkExport(source, format, controller.signal, (progress) =>
        set((s) => (s.job ? { job: { ...s.job, ...progress } } : s))
      );
      toast({
        title: outcome.exported ? 'Export ready' : 'Nothing to export',
        description: outcome.exported
          ? `${outcome.exported} message${outcome.exported === 1 ? '' : 's'} saved to ${outcome.fileName}` +
            (outcome.incomplete ? ` (${outcome.incomplete} without a downloadable body).` : '.')
          : `${label} has no messages.`,
        type: outcome.exported ? 'success' : 'info',
      });
    } catch (err) {
      if (err instanceof ExportCancelledError) {
        toast({ title: 'Export cancelled', description: `Stopped exporting ${label}.`, type: 'info' });
      } else {
        toast({ title: 'Export failed', description: err instanceof Error ? err.message : 'Unknown error', type: 'error' });
      }
    } finally {
      set({ job: null, controller: null });
    }
  },

  cancel: () => get().controller?.abort(),
}));
