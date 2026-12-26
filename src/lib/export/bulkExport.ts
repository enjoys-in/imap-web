import type { MailFolder, MailMessageMetadata } from '@/types';
import { emlFileName } from '@/lib/emlExport';
import { uniqueNames } from './zip';
import { ZipStreamWriter } from './zipStream';
import { mboxEntry } from './mbox';
import { safeFileName, localDateStamp } from './download';
import { listFolderMessages, mapWithConcurrency } from './collectMessages';
import { fetchMessageForExport } from './messageBytes';
import { memorySink, pickFileSink, type ByteSink, type SaveFileType } from './byteSink';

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

const FILE_TYPES: Record<ExportFormat, SaveFileType> = {
  zip: { description: 'ZIP archive of .eml files', mime: 'application/zip', extension: '.zip' },
  mbox: { description: 'mbox mailbox', mime: 'application/mbox', extension: '.mbox' },
};

export function sourceLabel(source: ExportSource): string {
  return source.kind === 'folder' ? source.folder.displayName : source.label;
}

/** Writes messages into the archive one at a time, in the order they arrive. */
interface ArchiveWriter {
  add(message: MailMessageMetadata, eml: Uint8Array, index: number): Promise<void>;
  finish(): Promise<void>;
}

function archiveWriter(format: ExportFormat, sink: ByteSink, messages: MailMessageMetadata[]): ArchiveWriter {
  if (format === 'zip') {
    const zip = new ZipStreamWriter(sink);
    const names = uniqueNames(messages.map((message) => emlFileName(message)));
    return {
      add: (message, eml, index) => zip.addEntry(names[index], eml, new Date(message.date)),
      finish: () => zip.finish(),
    };
  }
  return {
    add: (message, eml) => sink.write(mboxEntry({ sender: message.fromAddress, date: new Date(message.date), eml })),
    finish: () => sink.close(),
  };
}

/**
 * Collects, fetches and packages messages. Where the browser can write to a
 * file the user picks (File System Access API), each message is appended to
 * that file as soon as it arrives, so memory holds at most CONCURRENCY
 * messages; elsewhere the archive is assembled in memory and saved as one
 * download. Throws ExportCancelledError on abort or when the picker is closed.
 */
export async function runBulkExport(
  source: ExportSource,
  format: ExportFormat,
  signal: AbortSignal,
  onProgress: (progress: ExportProgress) => void
): Promise<ExportOutcome> {
  const fileName = `${safeFileName(sourceLabel(source), 'mail')}-${localDateStamp()}.${format}`;
  // First await: the save picker needs the click that started the export.
  const sink = (await pickFileSink(fileName, FILE_TYPES[format])) ?? memorySink(fileName, FILE_TYPES[format].mime);

  try {
    const messages =
      source.kind === 'folder'
        ? await listFolderMessages(source.folder, signal, (loaded) =>
            onProgress({ phase: 'listing', done: loaded, total: Math.max(loaded, source.folder.totalCount) })
          )
        : source.messages;

    const archive = archiveWriter(format, sink, messages);
    let writing: Promise<void> = Promise.resolve();
    let done = 0;
    let incomplete = 0;
    onProgress({ phase: 'fetching', done, total: messages.length });
    await mapWithConcurrency(messages, CONCURRENCY, signal, async (message, index) => {
      const { bytes, incomplete: partial } = await fetchMessageForExport(message, signal);
      if (partial) incomplete++;
      // Writes are serialised; each worker waits for its own write, which
      // bounds how many fetched messages wait in memory.
      const write = writing.then(() => archive.add(message, bytes, index));
      writing = write.catch(() => undefined);
      await write;
      done++;
      onProgress({ phase: 'fetching', done, total: messages.length });
    });

    onProgress({ phase: 'packing', done: messages.length, total: messages.length });
    await archive.finish();
    return { fileName, exported: messages.length, incomplete };
  } catch (err) {
    await sink.abort().catch(() => undefined);
    throw err;
  }
}
