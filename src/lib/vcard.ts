export interface ContactRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  birthday?: string; // YYYY-MM-DD
  notes?: string;
  groups: string[];
  starred?: boolean;
  source?: 'local' | 'carddav' | 'mail';
  updatedAt?: string;
}

function escapeVCard(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function unescapeVCard(val: string): string {
  return val.replace(/\\n/gi, '\n').replace(/\\;/g, ';').replace(/\\,/g, ',').replace(/\\\\/g, '\\');
}

export function serializeContactsToVCard(contacts: ContactRecord[]): string {
  return contacts
    .map((c) => {
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `UID:${c.id}`,
        `FN:${escapeVCard(c.name || c.email)}`,
        `EMAIL;TYPE=INTERNET:${c.email}`,
      ];
      if (c.phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(c.phone)}`);
      if (c.company) lines.push(`ORG:${escapeVCard(c.company)}`);
      if (c.birthday) lines.push(`BDAY:${c.birthday}`);
      if (c.groups?.length) lines.push(`CATEGORIES:${c.groups.map(escapeVCard).join(',')}`);
      if (c.notes) lines.push(`NOTE:${escapeVCard(c.notes)}`);
      lines.push('END:VCARD');
      return lines.join('\r\n');
    })
    .join('\r\n');
}

export function parseVCardText(raw: string): ContactRecord[] {
  const unfolded = raw.replace(/\r?\n[ \t]/g, '');
  const blocks = unfolded.split(/BEGIN:VCARD/i).slice(1);
  const out: ContactRecord[] = [];

  for (const block of blocks) {
    const endIdx = block.search(/END:VCARD/i);
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block;
    const lines = body.split(/\r?\n/);

    let name = '';
    let email = '';
    let phone = '';
    let company = '';
    let birthday = '';
    let notes = '';
    let groups: string[] = [];
    let uid = '';

    for (const line of lines) {
      const sep = line.indexOf(':');
      if (sep < 0) continue;
      const key = line.slice(0, sep).split(';')[0].toUpperCase();
      const val = unescapeVCard(line.slice(sep + 1).trim());
      if (key === 'FN' && !name) name = val;
      else if (key === 'N' && !name) {
        const parts = val.split(';').filter(Boolean);
        name = parts.reverse().join(' ').trim();
      } else if (key === 'EMAIL' && !email) email = val;
      else if (key === 'TEL' && !phone) phone = val;
      else if (key === 'ORG' && !company) company = val.split(';')[0];
      else if (key === 'BDAY' && !birthday) birthday = val;
      else if (key === 'NOTE' && !notes) notes = val;
      else if (key === 'UID' && !uid) uid = val;
      else if (key === 'CATEGORIES') {
        groups = val.split(',').map((g) => g.trim()).filter(Boolean);
      }
    }

    if (email) {
      out.push({
        id: uid || `vcf-${Date.now()}-${out.length}`,
        name: name || email.split('@')[0],
        email: email.toLowerCase(),
        phone: phone || undefined,
        company: company || undefined,
        birthday: birthday || undefined,
        notes: notes || undefined,
        groups,
        source: 'local',
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return out;
}

export function downloadVCardFile(contacts: ContactRecord[], filename = 'airsend-contacts.vcf') {
  const content = serializeContactsToVCard(contacts);
  const blob = new Blob([content], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
