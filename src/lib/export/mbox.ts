/**
 * mboxrd writer: each message starts with a "From " separator line, and any
 * body line matching /^>*From / gains one more ">" so readers can reverse it.
 */

export interface MboxMessage {
  /** Envelope sender for the separator line. */
  sender: string;
  date: Date;
  /** Full RFC 5322 message (CRLF or LF line endings), as text or as the raw bytes. */
  eml: string | Uint8Array;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** asctime() style UTC date used by the separator: "Sun Dec 27 09:05:00 2026". */
function asctime(date: Date): string {
  const d = Number.isNaN(date.getTime()) ? new Date() : date;
  const two = (n: number) => String(n).padStart(2, '0');
  const time = `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}`;
  return `${WEEKDAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, ' ')} ${time} ${d.getUTCFullYear()}`;
}

function separator(message: MboxMessage): string {
  const sender = (message.sender || 'MAILER-DAEMON').replace(/\s+/g, '') || 'MAILER-DAEMON';
  return `From ${sender} ${asctime(message.date)}`;
}

export function escapeMboxrd(eml: string): string {
  return eml
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => (/^>*From /.test(line) ? `>${line}` : line))
    .join('\n');
}

/** Bytes as a string of U+0000..U+00FF, so line handling never alters 8-bit content. */
function bytesToBinary(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return binary;
}

function binaryToBytes(binary: string): Uint8Array {
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i) & 0xff;
  return bytes;
}

/** One message as mbox bytes: separator line plus the escaped message. */
export function mboxEntry(message: MboxMessage): Uint8Array {
  if (typeof message.eml === 'string') {
    const body = escapeMboxrd(message.eml).replace(/\n*$/, '\n');
    return new TextEncoder().encode(`${separator(message)}\n${body}\n`);
  }
  // Raw source: escape on the byte level and keep the bytes as they are.
  const head = new TextEncoder().encode(`${separator(message)}\n`);
  const body = binaryToBytes(`${escapeMboxrd(bytesToBinary(message.eml)).replace(/\n*$/, '\n')}\n`);
  const out = new Uint8Array(head.length + body.length);
  out.set(head);
  out.set(body, head.length);
  return out;
}

export function buildMbox(messages: MboxMessage[]): Blob {
  return new Blob(
    messages.map((message) => mboxEntry(message) as Uint8Array<ArrayBuffer>),
    { type: 'application/mbox' }
  );
}
