import type { Account, AccountFormData } from '@/types';
import type { AccountUpdate, SmtpSettingsInput } from '@/lib/api/handlers/accountServer';

const SMTP_KEYS: (keyof AccountFormData)[] = [
  'useSameAuth', 'smtpHost', 'smtpPort', 'smtpSecurity', 'smtpUsername', 'smtpPassword',
];

/**
 * SMTP settings from the server form. Credentials left empty are kept as the
 * server has them (GET /accounts does not return them). With "use same
 * credentials" and a newly typed IMAP password, the IMAP login is sent for SMTP.
 */
export function smtpFromForm(form: AccountFormData): SmtpSettingsInput {
  const sharedLogin = form.useSameAuth && Boolean(form.imapPassword);
  return {
    smtpHost: form.smtpHost,
    smtpPort: Number(form.smtpPort),
    smtpSecurity: form.smtpSecurity,
    sharesLogin: form.useSameAuth,
    smtpUsername: form.useSameAuth ? (sharedLogin ? form.imapUsername : undefined) : form.smtpUsername,
    smtpPassword: form.useSameAuth ? (sharedLogin ? form.imapPassword : undefined) : form.smtpPassword,
  };
}

const IMAP_SERVER_KEYS: (keyof AccountFormData)[] = ['imapHost', 'imapPort', 'imapSecurity'];

/** Why the SMTP part of the form cannot be checked or saved, or null. */
export function validateSmtpForm(form: AccountFormData): string | null {
  if (!form.smtpHost.trim() || !Number(form.smtpPort)) return 'Enter the SMTP server and port.';
  if (!form.useSameAuth && !form.smtpUsername?.trim()) return 'Enter the SMTP username, or use the IMAP credentials.';
  return null;
}

export function smtpFieldsChanged(form: AccountFormData, initial: AccountFormData): boolean {
  return SMTP_KEYS.some((key) => form[key] !== initial[key]);
}

/**
 * The PATCH /accounts/:id body for what changed in the server form. The
 * username is the account itself, so it is never sent.
 * A new IMAP password also updates SMTP when both share credentials.
 */
export function buildAccountUpdate(
  account: Account,
  initial: AccountFormData,
  form: AccountFormData
): { update: AccountUpdate | null; error: string | null } {
  const update: AccountUpdate = {};
  if (form.displayName.trim() !== initial.displayName.trim()) update.displayName = form.displayName;
  if (form.imapPassword) update.imapPassword = form.imapPassword;
  if (IMAP_SERVER_KEYS.some((key) => form[key] !== initial[key])) {
    if (!form.imapHost.trim() || !Number(form.imapPort)) return { update: null, error: 'Enter the IMAP server and port.' };
    update.imap = { imapHost: form.imapHost, imapPort: Number(form.imapPort), imapSecurity: form.imapSecurity };
  }

  const sharedPasswordChange = Boolean(form.imapPassword) && form.useSameAuth && account.smtpConfigured !== false;
  if (smtpFieldsChanged(form, initial) || sharedPasswordChange) {
    const invalid = validateSmtpForm(form);
    if (invalid) return { update: null, error: invalid };
    update.smtp = smtpFromForm(form);
  }
  return { update: Object.keys(update).length > 0 ? update : null, error: null };
}
