/**
 * Pure parsing for the "Message headers & source" inspector: header fields,
 * SPF / DKIM / DMARC verdicts and the Received relay chain of a raw
 * RFC 5322 header block. No React, no network.
 */

export interface HeaderField {
  name: string;
  value: string;
}

export type AuthMethod = 'spf' | 'dkim' | 'dmarc';
export type AuthVerdict = 'pass' | 'fail' | 'softfail' | 'neutral' | 'none' | 'temperror' | 'permerror' | 'policy';
export type VerdictTone = 'good' | 'bad' | 'warn' | 'neutral';

export interface AuthCheck {
  method: AuthMethod;
  verdict: AuthVerdict;
  /** The remainder of the clause, e.g. "smtp.mailfrom=example.com". */
  detail: string;
  /** Which header the verdict came from. */
  source: string | null;
}

export interface ReceivedHop {
  /** 1-based, oldest hop first. */
  index: number;
  from: string | null;
  by: string | null;
  protocol: string | null;
  date: Date | null;
  /** Time since the previous hop, or null when either timestamp is missing. */
  delayMs: number | null;
  raw: string;
}

export interface KeyHeader {
  label: string;
  value: string;
}

export interface HeaderReport {
  fields: HeaderField[];
  auth: AuthCheck[];
  /** Host that stamped the Authentication-Results we trusted. */
  authServer: string | null;
  hops: ReceivedHop[];
  keyHeaders: KeyHeader[];
}

const AUTH_METHODS: AuthMethod[] = ['spf', 'dkim', 'dmarc'];
const VERDICTS = new Set<AuthVerdict>(['pass', 'fail', 'softfail', 'neutral', 'none', 'temperror', 'permerror', 'policy']);
const KEY_HEADER_NAMES = [
  'From',
  'To',
  'Reply-To',
  'Return-Path',
  'Subject',
  'Date',
  'Message-ID',
  'List-Unsubscribe',
  'X-Mailer',
  'Content-Type',
];

/** Splits a header block into fields in their original order, unfolding continuation lines. */
export function parseHeaderFields(raw: string | null | undefined): HeaderField[] {
  if (!raw) return [];
  const head = raw.split(/\r?\n\r?\n/)[0];
  const unfolded = head.replace(/\r?\n[ \t]+/g, ' ');
  const fields: HeaderField[] = [];
  for (const line of unfolded.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    fields.push({ name: line.slice(0, colon).trim(), value: line.slice(colon + 1).trim() });
  }
  return fields;
}

function valuesOf(fields: HeaderField[], name: string): string[] {
  const lower = name.toLowerCase();
  return fields.filter((f) => f.name.toLowerCase() === lower).map((f) => f.value);
}

function toVerdict(word: string): AuthVerdict | null {
  const lower = word.toLowerCase();
  if (lower === 'hardfail') return 'fail';
  return VERDICTS.has(lower as AuthVerdict) ? (lower as AuthVerdict) : null;
}

function checksIn(header: string, source: string): Map<AuthMethod, AuthCheck> {
  const found = new Map<AuthMethod, AuthCheck>();
  for (const clause of header.split(';')) {
    const match = /^\s*(spf|dkim|dmarc)\s*=\s*([a-z]+)\b(.*)$/i.exec(clause);
    if (!match) continue;
    const method = match[1].toLowerCase() as AuthMethod;
    const verdict = toVerdict(match[2]);
    if (!verdict) continue;
    const previous = found.get(method);
    // Several DKIM signatures: a single pass is enough to authenticate.
    if (previous && (previous.verdict === 'pass' || verdict !== 'pass')) continue;
    found.set(method, { method, verdict, detail: match[3].replace(/\s+/g, ' ').trim(), source });
  }
  return found;
}

/**
 * SPF / DKIM / DMARC verdicts. The topmost Authentication-Results header was
 * added by the receiving server and is the one to trust; ARC results and
 * Received-SPF fill in what it does not mention.
 */
export function parseAuthResults(fields: HeaderField[]): { checks: AuthCheck[]; server: string | null } {
  const authHeaders = valuesOf(fields, 'Authentication-Results');
  const arcHeaders = valuesOf(fields, 'ARC-Authentication-Results');
  const primary = authHeaders[0] ? checksIn(authHeaders[0], 'Authentication-Results') : new Map<AuthMethod, AuthCheck>();
  const arc = arcHeaders[0] ? checksIn(arcHeaders[0], 'ARC-Authentication-Results') : new Map<AuthMethod, AuthCheck>();

  const receivedSpf = valuesOf(fields, 'Received-SPF')[0];
  const spfWord = receivedSpf ? toVerdict(receivedSpf.split(/\s+/)[0] ?? '') : null;

  const checks = AUTH_METHODS.map((method): AuthCheck => {
    const hit = primary.get(method) ?? arc.get(method);
    if (hit) return hit;
    if (method === 'spf' && spfWord && receivedSpf) {
      return { method, verdict: spfWord, detail: receivedSpf.slice(spfWord.length).trim(), source: 'Received-SPF' };
    }
    return { method, verdict: 'none', detail: 'No result recorded by the receiving server', source: null };
  });

  const server = authHeaders[0]?.split(';')[0]?.trim().split(/\s+/)[0] || null;
  return { checks, server };
}

function parseDate(text: string | undefined): Date | null {
  if (!text) return null;
  const date = new Date(text.replace(/\s*\([^)]*\)\s*$/, '').trim());
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Received headers, oldest hop first, with the delay between consecutive hops. */
export function parseReceivedHops(fields: HeaderField[]): ReceivedHop[] {
  const chronological = valuesOf(fields, 'Received').reverse();
  let previous: Date | null = null;
  return chronological.map((raw, i) => {
    const semicolon = raw.lastIndexOf(';');
    const route = semicolon >= 0 ? raw.slice(0, semicolon) : raw;
    const date = parseDate(semicolon >= 0 ? raw.slice(semicolon + 1) : undefined);
    const from = /\bfrom\s+([^\s;]+)(?:\s+\(([^)]*)\))?/i.exec(route);
    const by = /\bby\s+([^\s;]+)/i.exec(route);
    const protocol = /\bwith\s+([^\s;]+)/i.exec(route);
    const delayMs = date && previous ? Math.max(0, date.getTime() - previous.getTime()) : null;
    if (date) previous = date;
    return {
      index: i + 1,
      from: from ? (from[2] ? `${from[1]} (${from[2]})` : from[1]) : null,
      by: by?.[1] ?? null,
      protocol: protocol?.[1] ?? null,
      date,
      delayMs,
      raw,
    };
  });
}

export function pickKeyHeaders(fields: HeaderField[]): KeyHeader[] {
  return KEY_HEADER_NAMES.flatMap((label) => {
    const values = valuesOf(fields, label);
    return values.length ? [{ label, value: values.join(', ') }] : [];
  });
}

export function buildHeaderReport(raw: string | null | undefined): HeaderReport {
  const fields = parseHeaderFields(raw);
  const { checks, server } = parseAuthResults(fields);
  return { fields, auth: checks, authServer: server, hops: parseReceivedHops(fields), keyHeaders: pickKeyHeaders(fields) };
}

export function verdictTone(verdict: AuthVerdict): VerdictTone {
  if (verdict === 'pass') return 'good';
  if (verdict === 'fail' || verdict === 'permerror') return 'bad';
  if (verdict === 'softfail' || verdict === 'temperror' || verdict === 'policy') return 'warn';
  return 'neutral';
}

/** "850 ms", "12 s", "3 min 5 s", "2 h 4 min". */
export function formatDelay(ms: number | null): string {
  if (ms === null) return '—';
  if (ms < 1000) return `${ms} ms`;
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${seconds % 60 ? ` ${seconds % 60} s` : ''}`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
}
