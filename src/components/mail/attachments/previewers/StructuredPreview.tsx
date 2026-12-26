'use client';

import React, { useMemo } from 'react';
import { Calendar, Loader2, MapPin, User, UserPlus } from '@/components/ui/icons';
import { parseIcsInvite } from '@/lib/icsParser';
import { parseVCardText } from '@/lib/vcard';
import { useContactsStore } from '@/stores/useContactsStore';
import { useToastStore } from '@/stores/useToastStore';
import { useDecodedText } from '../useDecodedText';
import { PREVIEW_BUTTON } from './PreviewStatus';

const PANEL =
  'w-full max-w-lg max-h-full overflow-auto rounded-xl bg-white dark:bg-[#1f1f1f] text-neutral-900 dark:text-neutral-100 shadow-xl p-5 space-y-3 text-sm';

function Unreadable({ what }: { what: string }) {
  return <p className="text-sm text-neutral-300">No {what} could be read from this file. Download it to open it in another app.</p>;
}

/** Event summary of an .ics attachment. */
export function CalendarPreview({ blob }: { blob: Blob }) {
  const decoded = useDecodedText(blob);
  const event = useMemo(() => (decoded ? parseIcsInvite(decoded.text) : null), [decoded]);
  if (!decoded) return <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />;
  if (!event) return <Unreadable what="calendar event" />;

  const dateOptions: Intl.DateTimeFormatOptions = event.isAllDay
    ? { dateStyle: 'full' }
    : { dateStyle: 'full', timeStyle: 'short' };
  const when = `${event.start.toLocaleString(undefined, dateOptions)} – ${event.end.toLocaleString(undefined, dateOptions)}`;

  return (
    <div className={PANEL}>
      <div className="flex items-start gap-3">
        <Calendar className="w-6 h-6 text-[#0078d4] shrink-0 mt-0.5" />
        <div className="min-w-0">
          <h3 className="font-semibold text-base break-words">{event.summary || '(No title)'}</h3>
          <p className="text-xs text-neutral-500">{when}</p>
          {event.status === 'CANCELLED' && <p className="text-xs font-semibold text-rose-600 mt-1">Cancelled</p>}
        </div>
      </div>
      {event.location && (
        <p className="flex items-center gap-2 text-xs">
          <MapPin className="w-3.5 h-3.5 text-neutral-400" /> {event.location}
        </p>
      )}
      {(event.organizer.name || event.organizer.email) && (
        <p className="text-xs text-neutral-600 dark:text-neutral-400">
          Organizer: {event.organizer.name || event.organizer.email}
          {event.organizer.name && event.organizer.email && ` <${event.organizer.email}>`}
        </p>
      )}
      {event.attendees.length > 0 && (
        <p className="text-xs text-neutral-600 dark:text-neutral-400">
          {event.attendees.length} attendee{event.attendees.length === 1 ? '' : 's'}:{' '}
          {event.attendees.map((a) => a.name || a.email).join(', ')}
        </p>
      )}
      {event.description && (
        <p className="text-xs whitespace-pre-wrap border-t border-neutral-200 dark:border-neutral-800 pt-3">{event.description}</p>
      )}
    </div>
  );
}

/** Contact summary of a .vcf attachment, with "Add to People" (local address book). */
export function VCardPreview({ blob }: { blob: Blob }) {
  const decoded = useDecodedText(blob);
  const contacts = useMemo(() => (decoded ? parseVCardText(decoded.text) : []), [decoded]);
  const importContacts = useContactsStore((s) => s.importContacts);
  const addToast = useToastStore((s) => s.addToast);
  if (!decoded) return <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />;
  if (contacts.length === 0) return <Unreadable what="contact with an e-mail address" />;

  const addAll = () => {
    const { added, updated } = importContacts(contacts.map((c) => ({ ...c, groups: [...c.groups] })));
    addToast({ title: 'Added to People', description: `Added ${added}, updated ${updated} contact${added + updated === 1 ? '' : 's'}.`, type: 'success' });
  };

  return (
    <div className={PANEL}>
      <ul className="space-y-3">
        {contacts.map((c) => (
          <li key={c.id} className="flex items-start gap-3">
            <User className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
            <div className="min-w-0 text-xs space-y-0.5">
              <p className="font-semibold text-sm break-words">{c.name}</p>
              <p className="text-neutral-600 dark:text-neutral-400 break-all">{c.email}</p>
              {c.phone && <p className="text-neutral-600 dark:text-neutral-400">{c.phone}</p>}
              {c.company && <p className="text-neutral-600 dark:text-neutral-400">{c.company}</p>}
            </div>
          </li>
        ))}
      </ul>
      <button type="button" onClick={addAll} className={PREVIEW_BUTTON}>
        <UserPlus className="w-3.5 h-3.5" /> Add to People
      </button>
    </div>
  );
}
