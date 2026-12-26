import { emailsApi } from '@/lib/api';
import type { MailFolder, MailMessageMetadata } from '@/types';
import type { MessageBody } from '@/lib/emlExport';

const PAGE_SIZE = 100;

export class ExportCancelledError extends Error {
  constructor() {
    super('Export cancelled');
    this.name = 'ExportCancelledError';
  }
}

function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) throw new ExportCancelledError();
}

/** Every message in a folder, paging through the server listing. */
export async function listFolderMessages(
  folder: MailFolder,
  signal: AbortSignal,
  onPage?: (loaded: number) => void
): Promise<MailMessageMetadata[]> {
  const all: MailMessageMetadata[] = [];
  const seen = new Set<string>();
  for (let page = 1; ; page++) {
    throwIfAborted(signal);
    const batch = await emailsApi.getEmailsMetadata(folder, folder.accountId || undefined, page, PAGE_SIZE);
    for (const message of batch) {
      if (seen.has(message.id)) continue;
      seen.add(message.id);
      all.push(message);
    }
    onPage?.(all.length);
    const reachedTotal = folder.totalCount > 0 && all.length >= folder.totalCount;
    if (batch.length < PAGE_SIZE || reachedTotal) return all;
  }
}

/** Runs `worker` over `items` with at most `limit` in flight; results keep input order. */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  signal: AbortSignal,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      throwIfAborted(signal);
      const index = next++;
      results[index] = await worker(items[index], index);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  throwIfAborted(signal);
  return results;
}

/** Fetches a body, falling back to the preview so one failure does not sink the export. */
export async function fetchBodySafely(message: MailMessageMetadata): Promise<{ body: MessageBody; failed: boolean }> {
  try {
    const body = await emailsApi.getEmailBody(message.id, message.folderId);
    return { body: { bodyHtml: body.bodyHtml, bodyText: body.bodyText }, failed: !body.bodyHtml && !body.bodyText };
  } catch {
    return { body: { bodyText: message.preview }, failed: true };
  }
}
