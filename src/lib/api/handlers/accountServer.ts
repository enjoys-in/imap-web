import { apiClient, apiRequest } from '../client';
import type { TransportSecurity } from '@/types';

/** Outgoing server settings. Username and password fall back to the stored ones when left out. */
export interface SmtpSettingsInput {
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: TransportSecurity;
  smtpUsername?: string;
  smtpPassword?: string;
  sharesLogin?: boolean;
}

export interface ImapServerInput {
  imapHost: string;
  imapPort: number;
  imapSecurity: TransportSecurity;
}

export interface ServerCheck {
  ok: boolean;
  error: string | null;
}

export interface ConnectionTestResult {
  ok: boolean;
  /** Null when IMAP was not tested. */
  imap: ServerCheck | null;
  /** Null when SMTP was not tested. */
  smtp: ServerCheck | null;
}

export interface AccountUpdate {
  displayName?: string;
  imap?: ImapServerInput;
  smtp?: SmtpSettingsInput;
  /** A new IMAP password; checked against the IMAP server before it is stored. */
  imapPassword?: string;
}

export interface UpdatedAccount {
  id: string;
  displayName: string;
  email: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: TransportSecurity;
  smtpConfigured: boolean;
  smtpWarning?: string | null;
}

function smtpBody(smtp: SmtpSettingsInput): Record<string, unknown> {
  return {
    smtp_host: smtp.smtpHost.trim(),
    smtp_port: Number(smtp.smtpPort),
    // nodemailer `secure` means implicit TLS (465); STARTTLS upgrades a plain connection.
    smtp_secure: smtp.smtpSecurity === 'SslOnConnect',
    ...(smtp.smtpUsername?.trim() ? { smtp_username: smtp.smtpUsername.trim() } : {}),
    ...(smtp.smtpPassword ? { smtp_password: smtp.smtpPassword } : {}),
    ...(smtp.sharesLogin ? { smtp_shares_login: true } : {}),
  };
}

/**
 * POST /accounts/test with `smtpOnly`: checks the outgoing server for the
 * signed-in account without saving anything. Missing credentials are taken
 * from the account on the server.
 */
export async function testSmtpSettings(smtp: SmtpSettingsInput): Promise<ConnectionTestResult> {
  const data = await apiClient.post<{ result: ConnectionTestResult }>('/accounts/test', {
    smtpOnly: true,
    ...smtpBody(smtp),
  });
  const result = data.result;
  return { ok: Boolean(result?.ok), imap: result?.imap ?? null, smtp: result?.smtp ?? null };
}

/**
 * PATCH /accounts/:id: saves the display name, SMTP settings (which also turns
 * sending on) or a new IMAP password. The server verifies new credentials first
 * and rejects the whole change when a check fails.
 */
export async function updateAccount(accountId: string, update: AccountUpdate): Promise<UpdatedAccount> {
  const body: Record<string, unknown> = {
    ...(update.displayName !== undefined ? { display_name: update.displayName.trim() } : {}),
    ...(update.imap
      ? {
          imap_host: update.imap.imapHost.trim(),
          imap_port: update.imap.imapPort,
          imap_secure: update.imap.imapSecurity === 'SslOnConnect',
        }
      : {}),
    ...(update.smtp ? smtpBody(update.smtp) : {}),
    ...(update.imapPassword ? { imap_password: update.imapPassword } : {}),
  };
  const data = await apiRequest<{ result: UpdatedAccount }>(`/accounts/${encodeURIComponent(accountId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    // The server only lets an account change itself, so send that account's session.
    accountId,
  });
  return data.result;
}
