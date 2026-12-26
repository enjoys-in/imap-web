export interface MailAddress {
  name: string;
  email: string;
}

const NEEDS_QUOTES = /[",;:<>@()[\]\\]/;
const NAMED_ADDRESS = /^(.*?)\s*<([^<>]*)>$/;

export function splitAddresses(value: string | undefined | null): string[] {
  const entries: string[] = [];
  let entry = '';
  let quoted = false;
  let escaped = false;
  let inAngle = false;
  for (const char of value ?? '') {
    if ((char === ',' || char === ';') && !quoted && !inAngle) {
      entries.push(entry);
      entry = '';
      continue;
    }
    entry += char;
    if (escaped) escaped = false;
    else if (quoted && char === '\\') escaped = true;
    else if (char === '"') quoted = !quoted;
    else if (!quoted && char === '<') inAngle = true;
    else if (!quoted && char === '>') inAngle = false;
  }
  entries.push(entry);
  if (quoted) return (value ?? '').split(/[,;]/).map((part) => part.trim()).filter(Boolean);
  return entries.map((part) => part.trim()).filter(Boolean);
}

export function parseAddress(entry: string): MailAddress {
  const match = NAMED_ADDRESS.exec(entry.trim());
  if (!match) return { name: '', email: entry.trim() };
  const name = match[1].trim().replace(/^"([\s\S]*)"$/, '$1').replace(/\\(["\\])/g, '$1').trim();
  return { name, email: match[2].trim() };
}

export const bareAddress = (entry: string): string => parseAddress(entry).email.toLowerCase();

export function formatAddress(name: string | undefined, email: string | undefined): string {
  const address = (email ?? '').trim();
  const label = (name ?? '').trim();
  if (!address || !label || label === address) return address;
  return `${NEEDS_QUOTES.test(label) ? `"${label.replace(/["\\]/g, '\\$&')}"` : label} <${address}>`;
}

export function uniqueAddresses(entries: readonly string[], excluded: ReadonlySet<string> = new Set()): string[] {
  const seen = new Set(excluded);
  return entries.filter((entry) => {
    const key = bareAddress(entry);
    if (!key.includes('@') || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
