/**
 * mboxrd writer: each message starts with a "From " separator line, and any
 * body line matching /^>*From / gains one more ">" so readers can reverse it.
 */

export interface MboxMessage {
  /** Envelope sender for the separator line. */
  sender: string;
  date: Date;
  /** Full RFC 5322 message (CRLF or LF line endings). */
  eml: string;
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

export function buildMbox(messages: MboxMessage[]): Blob {
  const chunks = messages.map((message) => {
    const body = escapeMboxrd(message.eml).replace(/\n*$/, '\n');
    return `${separator(message)}\n${body}\n`;
  });
  return new Blob(chunks, { type: 'application/mbox' });
}
