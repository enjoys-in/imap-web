/**
 * Link addresses for the compose editor's "Insert link" dialog (Ctrl+K).
 */

const LINK_PATTERN = /^(https?:\/\/[^\s/$.?#][^\s]*|mailto:[^\s@]+@[^\s@]+\.[^\s@]+)$/i;

/** Accepts http(s) and mailto links; bare domains and emails are completed. */
export function normalizeLinkUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  let candidate = value;
  if (/^[^\s@:/]+@[^\s@]+\.[^\s@]+$/.test(value)) candidate = `mailto:${value}`;
  else if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) candidate = `https://${value}`;
  if (!LINK_PATTERN.test(candidate)) return null;
  if (/^https?:/i.test(candidate)) {
    try {
      const url = new URL(candidate);
      if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    } catch {
      return null;
    }
  }
  return candidate;
}
