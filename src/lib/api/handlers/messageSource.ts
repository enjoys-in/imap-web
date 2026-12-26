import { getAuthToken, resolveEndpointUrl } from '../client';
import { withApiKeyInit, withApiKeyQuery } from '../apiKey';
import { getClientConfig } from '@/config/clientConfig';
import { toFolderPath } from '@/lib/folders';
import { APP_EVENTS, dispatchAppEvent } from '@/constants';

/**
 * GET /message-source: the message exactly as stored on the server (RFC 822).
 * The server streams it with no size limit and honours `Range: bytes=a-b`
 * (206 + Content-Range), so a preview never downloads a whole 80 MB message.
 * Kept binary so 8-bit and non-UTF-8 messages are not altered; the bytes are
 * a valid .eml file.
 */

interface SourceUrlOptions {
  /** `Content-Disposition: attachment`, for a plain browser download. */
  download?: boolean;
  /**
   * Auth in the URL (`token` and `api_key`), for navigations that cannot send
   * headers.
   */
  token?: string | null;
}

export function messageSourceUrl(folder: string, uid: string | number, options: SourceUrlOptions = {}): string {
  const cleanUid = String(uid).replace(/^msg-/, '');
  const path = toFolderPath(folder) ?? folder;
  let endpoint = `/message-source?folder=${encodeURIComponent(path)}&uid=${encodeURIComponent(cleanUid)}`;
  if (options.download) endpoint += '&download=1';
  if (options.token) endpoint += `&token=${encodeURIComponent(options.token)}`;
  const url = resolveEndpointUrl(endpoint, getClientConfig());
  return options.download || options.token ? withApiKeyQuery(url) : url;
}

function requestHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const config = getClientConfig();
  const token = getAuthToken();
  const headers: Record<string, string> = { ...extra };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (config.appName) headers['X-App-Name'] = config.appName;
  if (config.appVersion) headers['X-App-Version'] = config.appVersion;
  return headers;
}

/**
 * Fetches the source and returns the response once it is known to carry
 * message bytes (status 200 or 206). imap-api answers errors as JSON
 * ({ success: false, message }), sometimes with status 200.
 */
export async function openMessageSource(
  folder: string,
  uid: string | number,
  init: { signal?: AbortSignal; range?: string } = {}
): Promise<Response> {
  const headers = requestHeaders(init.range ? { Range: init.range } : {});
  const url = messageSourceUrl(folder, uid);
  const res = await fetch(url, withApiKeyInit(url, { credentials: 'include', headers, signal: init.signal }));
  if (res.status === 401) dispatchAppEvent(APP_EVENTS.UNAUTHORIZED, { status: 401 });
  if ((res.headers.get('content-type') || '').includes('application/json')) {
    const json = await res.json().catch(() => null);
    throw new Error(json?.message || `The message source could not be loaded (HTTP ${res.status}).`);
  }
  if (!res.ok) throw new Error(`The message source could not be loaded (HTTP ${res.status}).`);
  return res;
}

/** The whole message as bytes (exports). */
export async function getMessageSource(
  folder: string,
  uid: string | number,
  signal?: AbortSignal
): Promise<Uint8Array> {
  const res = await openMessageSource(folder, uid, { signal });
  return new Uint8Array(await res.arrayBuffer());
}

export interface MessageSourcePreview {
  /** The first bytes of the message (all of it when `truncated` is false). */
  bytes: Uint8Array;
  /** Size of the whole message, when the server reported it. */
  totalBytes: number | null;
  truncated: boolean;
}

/** Total length from "bytes 0-524287/91234567"; null for "*". */
export function totalFromContentRange(header: string | null): number | null {
  const match = /\/(\d+)\s*$/.exec(header ?? '');
  return match ? Number(match[1]) : null;
}

/** The first `maxBytes` of the message, via a Range request (206). */
export async function getMessageSourcePreview(
  folder: string,
  uid: string | number,
  maxBytes: number,
  signal?: AbortSignal
): Promise<MessageSourcePreview> {
  const res = await openMessageSource(folder, uid, { signal, range: `bytes=0-${maxBytes - 1}` });
  const fetched = new Uint8Array(await res.arrayBuffer());
  // A server that ignores Range answers 200 with everything; show only the start.
  const bytes = fetched.length > maxBytes ? fetched.subarray(0, maxBytes) : fetched;
  const totalBytes = res.status === 206 ? totalFromContentRange(res.headers.get('content-range')) : fetched.length;
  const truncated = totalBytes === null ? bytes.length >= maxBytes : totalBytes > bytes.length;
  return { bytes, totalBytes, truncated };
}

/**
 * Text for display: UTF-8 when the bytes are valid UTF-8, otherwise
 * Windows-1252 (a latin1 superset), which maps every byte to a character.
 * `partial` bytes may end inside a UTF-8 sequence; that tail is not an error.
 */
export function decodeMessageSource(bytes: Uint8Array, partial = false): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: partial });
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
