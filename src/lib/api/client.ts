import { getClientConfig } from '@/config/clientConfig';
import { targetsImapApi, withApiKey } from './apiKey';
import { getAuthToken, getTokenForAccount } from './tokenStorage';
import { readSessions } from '@/lib/accounts/sessionVault';
import { reportUnauthorized } from '@/lib/accounts/sessionExpiry';
import { moldApiResponse } from './moldResponse';
import { resolveEndpointUrl, isDirectBaseUrlRoute } from './directBaseRoutes';

export {
  getAuthToken,
  getTokenForAccount,
  setAuthToken,
  clearAuthToken,
  hasAuthToken,
  getCookie,
  setCookie,
  clearCookie,
  TOKEN_COOKIE_NAMES,
} from './tokenStorage';
export { moldApiResponse, type ApiResponse } from './moldResponse';
export { DIRECT_BASE_URL_ROUTES, isDirectBaseUrlRoute, resolveEndpointUrl } from './directBaseRoutes';

export class ApiHttpError extends Error {
  constructor(message: string, readonly httpStatus: number) {
    super(message);
  }
}

export interface ApiRequestOptions extends RequestInit {
  skipAuth?: boolean;
  /** Send this session token instead of the active account's. */
  token?: string;
  /** Send the token of this signed-in account (`acc-<id>`) instead of the active account's. */
  accountId?: string;
}

/** The token a request authenticates with: explicit, by account, else the tab's active account. */
function requestToken(options: ApiRequestOptions): string | null {
  if (options.skipAuth) return null;
  if (options.token) return options.token;
  if (options.accountId) return getTokenForAccount({ accountId: options.accountId });
  return getAuthToken();
}

const inflightGets = new Map<string, Promise<unknown>>();

/**
 * Core HTTP client that handles:
 * - Credentials & CORS cookies (`credentials: 'include'`)
 * - Bearer authorization headers
 * - Direct baseUrl routing for public autodiscover / autoconfig routes
 * - Standardized JSON molding: enforces { success, message, result }
 */
export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    return performRequest<T>(endpoint, options);
  }

  const key = `${requestToken(options) || ''}|${resolveEndpointUrl(endpoint, getClientConfig())}`;
  const pending = inflightGets.get(key);
  if (pending) {
    return (pending as Promise<T>).then((value) =>
      typeof value === 'object' && value !== null ? structuredClone(value) : value
    );
  }

  const request = performRequest<T>(endpoint, options).finally(() => {
    inflightGets.delete(key);
  });
  inflightGets.set(key, request);
  return request;
}

async function performRequest<T>(
  endpoint: string,
  options: ApiRequestOptions
): Promise<T> {
  const config = getClientConfig();
  const token = requestToken(options);

  const url = resolveEndpointUrl(endpoint, config);
  const isBaseRoute = isDirectBaseUrlRoute(endpoint);

  const headers: Record<string, string> = {};

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  // Set Authorization header unless skipped or targeting public direct base routes
  const sentToken = token && !isBaseRoute ? token : null;
  if (sentToken) {
    headers['Authorization'] = `Bearer ${sentToken}`;
  }

  // Set App identification headers
  if (config.appName) {
    headers['X-App-Name'] = config.appName;
  }
  if (config.appVersion) {
    headers['X-App-Version'] = config.appVersion;
  }

  if (options.headers) {
    if (options.headers instanceof Headers) {
      options.headers.forEach((val, key) => {
        headers[key] = val;
      });
    } else if (Array.isArray(options.headers)) {
      for (const [key, val] of options.headers) {
        headers[key] = val;
      }
    } else {
      Object.assign(headers, options.headers);
    }
  }

  // imap-api reads its httpOnly session cookie before the Authorization
  // header, and that cookie belongs to whichever mailbox signed in last. With
  // per-account tokens the cookie must not be sent, or every request would
  // act as that mailbox.
  const init: ApiRequestOptions = { ...options };
  delete init.token;
  delete init.accountId;
  delete init.skipAuth;
  const omitCookie = Boolean(sentToken) || (!options.skipAuth && !isBaseRoute && readSessions().length > 0);
  withApiKey(headers, url);
  const res = await fetch(url, {
    ...init,
    credentials: omitCookie ? 'omit' : 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    const json = await res.json().catch(() => null);

    if (!res.ok) {
      if (res.status === 401 && targetsImapApi(url)) reportUnauthorized(sentToken);
      let errorMsg = `HTTP ${res.status}: ${res.statusText}`;
      if (json && typeof json === 'object') {
        errorMsg = json.message || json.error || errorMsg;
      }
      throw new ApiHttpError(errorMsg, res.status);
    }

    const molded = moldApiResponse<T>(json, res.status, res.statusText);
    return molded as unknown as T;
  }

  if (!res.ok) {
    if (res.status === 401 && targetsImapApi(url)) reportUnauthorized(sentToken);
    const errorText = await res.text().catch(() => '');
    throw new ApiHttpError(errorText || `HTTP ${res.status}: ${res.statusText}`, res.status);
  }

  const text = await res.text();
  return text as unknown as T;
}

export const apiClient = {
  get<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    return apiRequest<T>(endpoint, { ...options, method: 'GET' });
  },

  post<T>(endpoint: string, body?: unknown, options?: ApiRequestOptions): Promise<T> {
    return apiRequest<T>(
      endpoint,
      {
        ...options,
        method: 'POST',
        body: body instanceof FormData ? body : (body !== undefined ? JSON.stringify(body) : undefined),
      }
    );
  },

  put<T>(endpoint: string, body?: unknown, options?: ApiRequestOptions): Promise<T> {
    return apiRequest<T>(
      endpoint,
      {
        ...options,
        method: 'PUT',
        body: body instanceof FormData ? body : (body !== undefined ? JSON.stringify(body) : undefined),
      }
    );
  },

  patch<T>(endpoint: string, body?: unknown, options?: ApiRequestOptions): Promise<T> {
    return apiRequest<T>(
      endpoint,
      {
        ...options,
        method: 'PATCH',
        body: body instanceof FormData ? body : (body !== undefined ? JSON.stringify(body) : undefined),
      }
    );
  },

  delete<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    return apiRequest<T>(endpoint, { ...options, method: 'DELETE' });
  },

  async unwrap<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    const res = await apiRequest<{ result?: T } | null>(endpoint, options);
    return (res?.result !== undefined ? res.result : res) as T;
  },
};
