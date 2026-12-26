export function getDomainFromEmail(email: string): string {
  if (!email) return '';
  const clean = email.replace(/.*<([^>]+)>.*/, '$1').trim();
  const parts = clean.split('@');
  return parts.length > 1 ? parts[1].toLowerCase().trim() : '';
}

const isLocalUrl = (url: string) => url.startsWith('/') || url.startsWith('data:') || url.startsWith('blob:');

/**
 * The sender's brand logo: only the BIMI logo the message itself carries
 * (`bimiLogoUrl`). Remote logos load only while "Connected experiences" is on
 * (Settings → Privacy and data); local and data: URLs always do.
 */
export function getBimiLogoUrl(explicitLogo: string | undefined, allowRemote: boolean): string | null {
  const logo = explicitLogo?.trim();
  if (!logo) return null;
  return allowRemote || isLocalUrl(logo) ? logo : null;
}
