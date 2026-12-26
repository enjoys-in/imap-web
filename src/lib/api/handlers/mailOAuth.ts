import { getClientConfig } from '@/config/clientConfig';

export type MailOAuthProvider = 'google' | 'microsoft';

export type MailOAuthProviders = Record<MailOAuthProvider, boolean>;

const NONE: MailOAuthProviders = { google: false, microsoft: false };

/** Path of the page the server sends the browser back to after sign-in. */
export const MAIL_OAUTH_RETURN_PATH = '/login/oauth';

const serverBase = () => (getClientConfig().baseUrl ?? '').replace(/\/+$/, '');

/** Which "Sign in with …" buttons this server supports (credentials configured). */
export async function getMailOAuthProviders(): Promise<MailOAuthProviders> {
  try {
    const res = await fetch(`${serverBase()}/oauth/mail/providers`, { credentials: 'include' });
    if (!res.ok) return NONE;
    const body = (await res.json()) as { result?: Partial<MailOAuthProviders> };
    return { google: Boolean(body.result?.google), microsoft: Boolean(body.result?.microsoft) };
  } catch {
    return NONE;
  }
}

/** Full-page URL that starts Google / Microsoft sign-in and returns to this app. */
export function mailOAuthStartUrl(provider: MailOAuthProvider): string {
  const back = `${window.location.origin}${MAIL_OAUTH_RETURN_PATH}`;
  return `${serverBase()}/oauth/mail/${provider}/start?${new URLSearchParams({ redirect: back })}`;
}

export interface MailOAuthResult {
  token?: string;
  mid?: string;
  email?: string;
  provider?: string;
  error?: string;
}

/** Reads the sign-in result the server put in the URL fragment (never the query). */
export function readMailOAuthResult(hash: string): MailOAuthResult {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const pick = (key: string) => params.get(key) ?? undefined;
  return { token: pick('token'), mid: pick('mid'), email: pick('email'), provider: pick('provider'), error: pick('error') };
}
