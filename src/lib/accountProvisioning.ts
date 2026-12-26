import type { Account, AccountFormData } from '@/types';

/** Body for POST /setup-stream and /validate (imap-api ImapRequestBody). */
export interface ProvisioningPayload {
  imap_host: string;
  imap_port: number;
  imap_secure: boolean;
  imap_username: string;
  imap_password: string;
  display_name: string;
  smtp_host: string;
  smtp_port: number;
  smtp_secure: boolean;
  uses_same_credentials: boolean;
  smtp_username?: string;
  smtp_password?: string;
}

export const EMPTY_ACCOUNT_FORM: AccountFormData = {
  displayName: '',
  email: '',
  provider: 'IMAP',
  imapHost: '',
  imapPort: 993,
  imapSecurity: 'SslOnConnect',
  imapUsername: '',
  imapPassword: '',
  useSameAuth: true,
  smtpHost: '',
  smtpPort: 587,
  smtpSecurity: 'StartTls',
  smtpUsername: '',
  smtpPassword: '',
};

/** Pre-fills the server form from an account the backend already knows. Passwords are never returned. */
export function formFromAccount(account: Account): AccountFormData {
  return {
    ...EMPTY_ACCOUNT_FORM,
    displayName: account.displayName || '',
    email: account.email,
    provider: account.accountType ?? 'IMAP',
    imapHost: account.imapHost || '',
    imapPort: account.imapPort || 993,
    imapSecurity: account.imapSecurity || 'SslOnConnect',
    imapUsername: account.userName || account.email,
    smtpHost: account.smtpHost || '',
    smtpPort: account.smtpPort || 587,
    smtpSecurity: account.smtpSecurity || 'StartTls',
    useSameAuth: account.smtpSharesLogin ?? true,
    smtpUsername: account.smtpSharesLogin === false ? account.smtpUserName || '' : '',
  };
}

/** Why the form cannot be submitted yet, or null when it is complete. */
export function validateAccountForm(form: AccountFormData): string | null {
  if (!form.email.includes('@')) return 'Enter the email address.';
  if (!form.imapHost.trim() || !form.imapPort) return 'Enter the IMAP server and port.';
  if (!form.imapPassword) return 'Enter the password (or app password) for this account.';
  if (!form.smtpHost.trim() || !form.smtpPort) return 'Enter the SMTP server and port.';
  if (!form.useSameAuth && (!form.smtpUsername?.trim() || !form.smtpPassword)) {
    return 'Enter the SMTP username and password, or use the IMAP credentials.';
  }
  return null;
}

export function toProvisioningPayload(form: AccountFormData): ProvisioningPayload {
  const email = form.email.trim();
  const username = form.imapUsername.trim() || email;
  return {
    imap_host: form.imapHost.trim(),
    imap_port: Number(form.imapPort),
    imap_secure: form.imapSecurity === 'SslOnConnect',
    imap_username: username,
    imap_password: form.imapPassword ?? '',
    display_name: form.displayName.trim() || email.split('@')[0],
    smtp_host: form.smtpHost.trim(),
    smtp_port: Number(form.smtpPort),
    // nodemailer `secure` means implicit TLS (465); STARTTLS upgrades a plain connection.
    smtp_secure: form.smtpSecurity === 'SslOnConnect',
    uses_same_credentials: form.useSameAuth,
    ...(form.useSameAuth
      ? {}
      : { smtp_username: form.smtpUsername?.trim(), smtp_password: form.smtpPassword }),
  };
}
