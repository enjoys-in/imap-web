import { getAuthToken, resolveEndpointUrl } from '../client';
import { getClientConfig } from '@/config/clientConfig';
import { toFolderPath } from '@/lib/folders';
import { APP_EVENTS, dispatchAppEvent } from '@/constants';

/**
 * GET /message-source: the message exactly as stored on the server (RFC 822),
 * as bytes. Kept binary so 8-bit and non-UTF-8 messages are not altered; the
 * bytes are a valid .eml file. Messages over the server limit (25 MB) are
 * refused with an error.
 */
export async function getMessageSource(
  folder: string,
  uid: string | number,
  signal?: AbortSignal
): Promise<Uint8Array> {
  const cleanUid = String(uid).replace(/^msg-/, '');
  const path = toFolderPath(folder) ?? folder;
  const endpoint = `/message-source?folder=${encodeURIComponent(path)}&uid=${encodeURIComponent(cleanUid)}`;
  const config = getClientConfig();
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (config.appName) headers['X-App-Name'] = config.appName;
  if (config.appVersion) headers['X-App-Version'] = config.appVersion;

  const res = await fetch(resolveEndpointUrl(endpoint, config), { credentials: 'include', headers, signal });
  if (res.status === 401) dispatchAppEvent(APP_EVENTS.UNAUTHORIZED, { status: 401 });

  // imap-api answers errors as JSON ({ success: false, message }), sometimes with status 200.
  if ((res.headers.get('content-type') || '').includes('application/json')) {
    const json = await res.json().catch(() => null);
    throw new Error(json?.message || `The message source could not be loaded (HTTP ${res.status}).`);
  }
  if (!res.ok) throw new Error(`The message source could not be loaded (HTTP ${res.status}).`);
  return new Uint8Array(await res.arrayBuffer());
}

/**
 * Text for display: UTF-8 when the bytes are valid UTF-8, otherwise
 * Windows-1252 (a latin1 superset), which maps every byte to a character.
 */
export function decodeMessageSource(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
