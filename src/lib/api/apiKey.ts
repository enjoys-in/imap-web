import { getClientConfig } from '@/config/clientConfig';

/** Header imap-api checks in production (AppMiddlewares.isApiProtected). */
export const API_KEY_HEADER = 'api_key';

export function getApiKey(): string {
  return getClientConfig().apiKey?.trim() || '';
}

/** True for absolute URLs on imap-api's origin, or for relative paths (resolved against it). */
export function targetsImapApi(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return true;
  try {
    const target = new URL(url).origin;
    const { apiUrl, baseUrl } = getClientConfig();
    return [apiUrl, baseUrl].some((base) => Boolean(base) && new URL(base as string).origin === target);
  } catch {
    return false;
  }
}

/** Adds the api_key header for imap-api requests; other services (CalDev, AI) never receive it. */
export function withApiKey<T extends Record<string, string>>(headers: T, url: string): T {
  const key = getApiKey();
  if (key && targetsImapApi(url)) (headers as Record<string, string>)[API_KEY_HEADER] = key;
  return headers;
}

/**
 * For requests that cannot carry headers (EventSource, <video>/<audio> src,
 * download links): the key goes in the query string as `api_key`.
 */
export function withApiKeyQuery(url: string): string {
  const key = getApiKey();
  if (!key || !targetsImapApi(url)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}${API_KEY_HEADER}=${encodeURIComponent(key)}`;
}

/** `fetch` options with the api_key header merged in (for direct fetches to imap-api). */
export function withApiKeyInit(url: string, init: RequestInit = {}): RequestInit {
  const headers = new Headers(init.headers);
  const key = getApiKey();
  if (key && targetsImapApi(url)) headers.set(API_KEY_HEADER, key);
  return { ...init, headers };
}
