import { getClientConfig } from '@/config/clientConfig';
import { getAuthToken } from '@/lib/api/client';
import { withApiKeyQuery } from '@/lib/api/apiKey';
import { toFolderPath } from '@/lib/folders';

/** Identifies one MIME part of one stored message. */
export interface AttachmentRef {
  folder: string;
  uid: string | number;
  part: string;
}

function cleanUid(uid: string | number): string {
  return String(uid).replace(/^msg-/, '');
}

/** Absolute imap-api URL of a part, without credentials. */
export function attachmentUrl(ref: AttachmentRef): string {
  const apiUrl = getClientConfig().apiUrl.replace(/\/+$/, '');
  const folder = encodeURIComponent(toFolderPath(ref.folder) ?? ref.folder);
  return `${apiUrl}/download-attachment?folder=${folder}&uid=${cleanUid(ref.uid)}&part=${encodeURIComponent(ref.part)}`;
}

/**
 * URL for <audio>/<video>, which cannot send an Authorization header: the
 * active account's token rides in ?token= and the deployment key in
 * ?api_key= (imap-api accepts both there).
 */
export function attachmentStreamUrl(ref: AttachmentRef): string {
  const token = getAuthToken();
  const url = attachmentUrl(ref);
  return withApiKeyQuery(token ? `${url}&token=${encodeURIComponent(token)}` : url);
}

/**
 * Fetch options for a part: the active account's bearer token and no cookie
 * (imap-api's cookie belongs to whichever mailbox signed in last).
 */
export function attachmentRequestInit(signal?: AbortSignal): RequestInit {
  const token = getAuthToken();
  return token
    ? { credentials: 'omit', headers: { Authorization: `Bearer ${token}` }, signal }
    : { credentials: 'include', signal };
}

/** Key that separates the same part of different signed-in accounts. */
export function attachmentKey(ref: AttachmentRef): string {
  return `${getAuthToken() ?? ''}|${attachmentUrl(ref)}`;
}
