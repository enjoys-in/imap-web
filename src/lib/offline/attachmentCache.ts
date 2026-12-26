import { attachmentCachingAllowed, retentionCutoff } from './offlinePolicy';
import { withApiKeyInit } from '@/lib/api/apiKey';

export const ATTACHMENT_CACHE = 'airsend-attachments-v1';
const CACHED_AT_HEADER = 'x-airsend-cached-at';

const hasCacheStorage = () => typeof window !== 'undefined' && 'caches' in window;

/** Cache key without the auth token query parameter, so a new session still hits. */
function cacheKey(url: string): string {
  try {
    const parsed = new URL(url, window.location.origin);
    parsed.searchParams.delete('token');
    return parsed.toString();
  } catch {
    return url;
  }
}

async function readCached(url: string): Promise<Blob | null> {
  if (!hasCacheStorage()) return null;
  try {
    const cache = await caches.open(ATTACHMENT_CACHE);
    const hit = await cache.match(cacheKey(url));
    return hit ? await hit.blob() : null;
  } catch {
    return null;
  }
}

async function writeCached(url: string, blob: Blob): Promise<void> {
  if (!hasCacheStorage() || !attachmentCachingAllowed()) return;
  try {
    const cache = await caches.open(ATTACHMENT_CACHE);
    const headers = { 'Content-Type': blob.type || 'application/octet-stream', [CACHED_AT_HEADER]: String(Date.now()) };
    await cache.put(cacheKey(url), new Response(blob, { headers }));
  } catch {
    // Quota exceeded or storage disabled: the download itself still succeeded.
  }
}

/**
 * Downloads an attachment. With offline attachments on, the bytes are kept in
 * Cache Storage and served from there when the network is unavailable.
 */
export async function fetchAttachmentBlob(url: string, init?: RequestInit): Promise<Blob> {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (offline) {
    const cached = await readCached(url);
    if (cached) return cached;
  }
  try {
    const res = await fetch(url, withApiKeyInit(url, init));
    if (!res.ok) throw new Error(`Attachment download failed (${res.status})`);
    const blob = await res.blob();
    void writeCached(url, blob);
    return blob;
  } catch (err) {
    const cached = await readCached(url);
    if (cached) return cached;
    throw err;
  }
}

export interface AttachmentCacheStats {
  files: number;
  bytes: number;
}

export async function getAttachmentCacheStats(): Promise<AttachmentCacheStats> {
  if (!hasCacheStorage() || !(await caches.has(ATTACHMENT_CACHE))) return { files: 0, bytes: 0 };
  const cache = await caches.open(ATTACHMENT_CACHE);
  const responses = await cache.matchAll();
  let bytes = 0;
  for (const res of responses) bytes += (await res.clone().blob()).size;
  return { files: responses.length, bytes };
}

export async function clearAttachmentCache(): Promise<void> {
  if (hasCacheStorage()) await caches.delete(ATTACHMENT_CACHE);
}

/** Drops attachments cached longer ago than the offline retention period. */
export async function pruneAttachmentCache(days: number): Promise<number> {
  const cutoff = retentionCutoff(days);
  if (cutoff === null || !hasCacheStorage() || !(await caches.has(ATTACHMENT_CACHE))) return 0;
  const cache = await caches.open(ATTACHMENT_CACHE);
  let removed = 0;
  for (const request of await cache.keys()) {
    const res = await cache.match(request);
    const cachedAt = Number(res?.headers.get(CACHED_AT_HEADER)) || 0;
    if (cachedAt < cutoff && (await cache.delete(request))) removed++;
  }
  return removed;
}
