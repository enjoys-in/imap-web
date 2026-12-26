import { apiClient } from '../client';
import { getCalendarBaseUrl } from './calendar';
import type { ContactRecord } from '@/lib/vcard';

const JMAP_CONTACTS_CAP = 'urn:ietf:params:jmap:contacts';
const JMAP_USING = ['urn:ietf:params:jmap:core', JMAP_CONTACTS_CAP];

export interface CardDavSyncResult {
  supported: boolean;
  contacts: ContactRecord[];
  message: string;
}

interface JmapSessionResponse {
  primaryAccounts?: Record<string, string>;
}

interface JmapAnniversaryDate {
  year?: number;
  month?: number;
  day?: number;
}

interface JmapContactCard {
  id: string;
  uid?: string;
  name?: { full?: string };
  emails?: Record<string, { address?: string }>;
  phones?: Record<string, { number?: string }>;
  organizations?: Record<string, { name?: string }>;
  notes?: Record<string, { note?: string }>;
  anniversaries?: Record<string, { kind?: string; date?: JmapAnniversaryDate }>;
  keywords?: Record<string, boolean>;
  addressBookIds?: Record<string, boolean>;
}

interface JmapSetResponse {
  created?: Record<string, { id?: string }>;
}

interface JmapContactsEnvelope {
  methodResponses?: Array<[string, { list?: JmapContactCard[]; created?: JmapSetResponse['created'] }]>;
}

function mapJmapCard(card: JmapContactCard): ContactRecord | null {
  const firstEmail = Object.values(card.emails || {}).find((e) => e?.address)?.address;
  if (!firstEmail) return null;
  const firstPhone = Object.values(card.phones || {}).find((p) => p?.number)?.number;
  const firstOrg = Object.values(card.organizations || {}).find((o) => o?.name)?.name;
  const firstNote = Object.values(card.notes || {}).find((n) => n?.note)?.note;
  const bdayObj = Object.values(card.anniversaries || {}).find((a) => a?.kind === 'birth' && a.date)?.date;
  const birthday =
    bdayObj?.year && bdayObj?.month && bdayObj?.day
      ? `${String(bdayObj.year).padStart(4, '0')}-${String(bdayObj.month).padStart(2, '0')}-${String(bdayObj.day).padStart(2, '0')}`
      : undefined;

  return {
    id: `carddav-${card.id}`,
    name: card.name?.full || firstEmail.split('@')[0],
    email: firstEmail.toLowerCase(),
    phone: firstPhone,
    company: firstOrg,
    notes: firstNote,
    birthday,
    groups: Object.keys(card.keywords || {}).filter((k) => card.keywords?.[k]),
    source: 'carddav',
    updatedAt: new Date().toISOString(),
  };
}

function buildJsContactPayload(contact: ContactRecord): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    '@type': 'Card',
    version: '1.0',
    kind: 'individual',
    name: { full: contact.name || contact.email.split('@')[0] },
    emails: { e1: { address: contact.email } },
  };
  if (contact.phone) payload.phones = { p1: { number: contact.phone } };
  if (contact.company) payload.organizations = { o1: { name: contact.company } };
  if (contact.notes) payload.notes = { c1: { note: contact.notes } };
  if (contact.groups?.length) {
    payload.keywords = Object.fromEntries(contact.groups.map((g) => [g, true]));
  }
  if (contact.birthday) {
    const [y, m, d] = contact.birthday.split('-').map((n) => Number.parseInt(n, 10));
    if (y && m && d) {
      payload.anniversaries = { bday1: { kind: 'birth', date: { year: y, month: m, day: d } } };
    }
  }
  return payload;
}

async function resolveContactsAccountId(): Promise<string | null> {
  const baseUrl = getCalendarBaseUrl();
  const session = await apiClient.get<JmapSessionResponse>(`${baseUrl}/jmap/session`);
  return session?.primaryAccounts?.[JMAP_CONTACTS_CAP] || null;
}

/**
 * Syncs contacts from enjoys-in/cal-dev via JMAP Contacts (RFC 9610).
 */
export async function syncCardDavContacts(): Promise<CardDavSyncResult> {
  const baseUrl = getCalendarBaseUrl();
  try {
    const accountId = await resolveContactsAccountId();
    if (!accountId) {
      return {
        supported: false,
        contacts: [],
        message: 'Connected DAV server does not advertise JMAP contacts; using local address book.',
      };
    }

    const envelope = await apiClient.post<JmapContactsEnvelope>(`${baseUrl}/jmap/api`, {
      using: JMAP_USING,
      methodCalls: [
        ['AddressBook/get', { accountId }, 'ab0'],
        ['ContactCard/get', { accountId }, 'cc0'],
      ],
    });

    const list =
      envelope?.methodResponses?.find(([m]) => m === 'ContactCard/get')?.[1]?.list || [];
    const mapped = list.map(mapJmapCard).filter((c): c is ContactRecord => Boolean(c));

    return {
      supported: true,
      contacts: mapped,
      message: `Synced ${mapped.length} contact${mapped.length === 1 ? '' : 's'} from CalDev (JMAP Contacts RFC 9610).`,
    };
  } catch (err) {
    return {
      supported: false,
      contacts: [],
      message:
        err instanceof Error
          ? `CardDAV sync unavailable (${err.message}). Kept local contacts.`
          : 'CardDAV sync unavailable. Kept local contacts.',
    };
  }
}

export async function pushCardDavContact(contact: ContactRecord): Promise<string | null> {
  const baseUrl = getCalendarBaseUrl();
  try {
    const accountId = await resolveContactsAccountId();
    if (!accountId) return null;

    const envelope = await apiClient.post<JmapContactsEnvelope>(`${baseUrl}/jmap/api`, {
      using: JMAP_USING,
      methodCalls: [
        ['ContactCard/set', { accountId, create: { c1: buildJsContactPayload(contact) } }, 'cc-create'],
      ],
    });

    const createdId =
      envelope?.methodResponses?.find(([m]) => m === 'ContactCard/set')?.[1]?.created?.c1?.id;
    return createdId ? `carddav-${createdId}` : null;
  } catch {
    return null;
  }
}

export async function updateCardDavContact(contact: ContactRecord): Promise<boolean> {
  if (!contact.id.startsWith('carddav-')) return false;
  const serverId = contact.id.slice('carddav-'.length);
  const baseUrl = getCalendarBaseUrl();
  try {
    const accountId = await resolveContactsAccountId();
    if (!accountId) return false;

    const patch: Record<string, unknown> = {
      name: { full: contact.name || contact.email.split('@')[0] },
      emails: { e1: { address: contact.email } },
      phones: contact.phone ? { p1: { number: contact.phone } } : null,
      organizations: contact.company ? { o1: { name: contact.company } } : null,
      notes: contact.notes ? { c1: { note: contact.notes } } : null,
      keywords: contact.groups?.length
        ? Object.fromEntries(contact.groups.map((g) => [g, true]))
        : null,
    };

    if (contact.birthday) {
      const [y, m, d] = contact.birthday.split('-').map((n) => Number.parseInt(n, 10));
      patch.anniversaries =
        y && m && d ? { bday1: { kind: 'birth', date: { year: y, month: m, day: d } } } : null;
    } else {
      patch.anniversaries = null;
    }

    await apiClient.post(`${baseUrl}/jmap/api`, {
      using: JMAP_USING,
      methodCalls: [['ContactCard/set', { accountId, update: { [serverId]: patch } }, 'cc-update']],
    });
    return true;
  } catch {
    return false;
  }
}

export async function deleteCardDavContact(contactId: string): Promise<boolean> {
  if (!contactId.startsWith('carddav-')) return false;
  const serverId = contactId.slice('carddav-'.length);
  const baseUrl = getCalendarBaseUrl();
  try {
    const accountId = await resolveContactsAccountId();
    if (!accountId) return false;

    await apiClient.post(`${baseUrl}/jmap/api`, {
      using: JMAP_USING,
      methodCalls: [['ContactCard/set', { accountId, destroy: [serverId] }, 'cc-destroy']],
    });
    return true;
  } catch {
    return false;
  }
}
