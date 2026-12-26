import type { MailFolder, MailMessageMetadata } from '@/types';
import { emlFileName } from '@/lib/emlExport';
import { buildZip, uniqueNames } from './zip';
import { buildMbox } from './mbox';
import { saveBlob, safeFileName, localDateStamp } from './download';
import { listFolderMessages, mapWithConcurrency } from './collectMessages';
import { fetchMessageForExport } from './messageBytes';

export type ExportFormat = 'mbox' | 'zip';
export type ExportPhase = 'listing' | 'fetching' | 'packing';

export type ExportSource =
  | { kind: 'folder'; folder: MailFolder }
  | { kind: 'messages'; label: string; messages: MailMessageMetadata[] };

export interface ExportProgress {
  phase: ExportPhase;
  done: number;
  total: number;
}

export interface ExportOutcome {
  fileName: string;
  exported: number;
  /** Messages exported without their body (preview only) or without some attachments because a fetch failed. */
  incomplete: number;
}

const CONCURRENCY = 4;

export function sourceLabel(source: ExportSource): string {
  return source.kind === 'folder' ? source.folder.displayName : source.label;
}

/** Collects, fetches and packages messages, then saves the archive. Throws ExportCancelledError on abort. */
export async function runBulkExport(
  source: ExportSource,
  format: ExportFormat,
  signal: AbortSignal,
  onProgress: (progress: ExportProgress) => void
): Promise<ExportOutcome> {
  const messages =
    source.kind === 'folder'
      ? await listFolderMessages(source.folder, signal, (loaded) =>
          onProgress({ phase: 'listing', done: loaded, total: Math.max(loaded, source.folder.totalCount) })
        )
      : source.messages;

  let done = 0;
  let incomplete = 0;
  onProgress({ phase: 'fetching', done, total: messages.length });
  const built = await mapWithConcurrency(messages, CONCURRENCY, signal, async (message) => {
    const { bytes, incomplete: partial } = await fetchMessageForExport(message, signal);
    if (partial) incomplete++;
    done++;
    onProgress({ phase: 'fetching', done, total: messages.length });
    return { message, eml: bytes };
  });

  onProgress({ phase: 'packing', done: messages.length, total: messages.length });
  const base = `${safeFileName(sourceLabel(source), 'mail')}-${localDateStamp()}`;
  const fileName = `${base}.${format}`;

  if (format === 'zip') {
    const names = uniqueNames(built.map(({ message }) => emlFileName(message)));
    saveBlob(buildZip(built.map(({ message, eml }, i) => ({ name: names[i], data: eml, date: new Date(message.date) }))), fileName);
  } else {
    saveBlob(buildMbox(built.map(({ message, eml }) => ({ sender: message.fromAddress, date: new Date(message.date), eml }))), fileName);
  }
  return { fileName, exported: built.length, incomplete };
}
