import { emailsApi } from '@/lib/api';
import { attachmentKey, type AttachmentRef } from './attachmentRequest';

/**
 * Session memory of downloaded parts, so a thumbnail, its preview and a
 * Download reuse one request. Concurrent callers share the in-flight request;
 * it is cancelled only when every caller has given up. Settled blobs are kept
 * up to MEMORY_BUDGET bytes, least recently used first out.
 */

const MEMORY_BUDGET = 150 * 1024 * 1024;

interface Entry {
  promise: Promise<Blob>;
  controller: AbortController;
  listeners: Set<(received: number) => void>;
  received: number;
  waiting: number;
  blob: Blob | null;
}

const entries = new Map<string, Entry>();

function evict(): void {
  let total = 0;
  for (const entry of entries.values()) total += entry.blob?.size ?? 0;
  // Map iteration is insertion order; touched entries are re-inserted, so the first is the oldest.
  for (const [key, entry] of entries) {
    if (total <= MEMORY_BUDGET) break;
    if (!entry.blob) continue;
    total -= entry.blob.size;
    entries.delete(key);
  }
}

function start(key: string, ref: AttachmentRef): Entry {
  const controller = new AbortController();
  const entry: Entry = { controller, listeners: new Set(), received: 0, waiting: 0, blob: null, promise: Promise.resolve(new Blob()) };
  entry.promise = emailsApi
    .downloadAttachment(ref.folder, ref.uid, ref.part, {
      signal: controller.signal,
      onProgress: (received) => {
        entry.received = received;
        entry.listeners.forEach((listener) => listener(received));
      },
    })
    .then(
      (blob) => {
        entry.blob = blob;
        evict();
        return blob;
      },
      (err) => {
        if (entries.get(key) === entry) entries.delete(key);
        throw err;
      }
    );
  entries.set(key, entry);
  return entry;
}

/** Downloads a part (or reuses the copy in memory). Aborting `signal` drops only this caller. */
export function loadAttachmentBlob(
  ref: AttachmentRef,
  options: { onProgress?: (received: number) => void; signal?: AbortSignal } = {}
): Promise<Blob> {
  const key = attachmentKey(ref);
  let entry = entries.get(key);
  if (entry) {
    entries.delete(key);
    entries.set(key, entry);
    if (entry.blob) return Promise.resolve(entry.blob);
  } else {
    entry = start(key, ref);
  }
  const current = entry;
  const { onProgress, signal } = options;
  if (onProgress) {
    current.listeners.add(onProgress);
    if (current.received) onProgress(current.received);
  }
  current.waiting++;

  return new Promise<Blob>((resolve, reject) => {
    let left = false;
    const leave = () => {
      if (left) return false;
      left = true;
      if (onProgress) current.listeners.delete(onProgress);
      current.waiting--;
      signal?.removeEventListener('abort', onAbort);
      return true;
    };
    function onAbort() {
      if (!leave()) return;
      if (current.waiting === 0 && !current.blob) {
        current.controller.abort();
        if (entries.get(key) === current) entries.delete(key);
      }
      reject(new DOMException('Aborted', 'AbortError'));
    }
    current.promise.then(
      (blob) => {
        if (leave()) resolve(blob);
      },
      (err) => {
        if (leave()) reject(err);
      }
    );
    if (signal?.aborted) onAbort();
    else signal?.addEventListener('abort', onAbort);
  });
}
