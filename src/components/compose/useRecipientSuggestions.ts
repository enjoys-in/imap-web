'use client';

import { useMemo } from 'react';
import { useMailContacts, type MailContact } from '@/hooks/useMailContacts';
import { useContactsStore } from '@/stores/useContactsStore';
import { useComposePreferences } from '@/lib/compose/composePreferences';

/**
 * Addresses offered while typing a recipient: recent senders, plus People
 * contacts when Composition > "Suggest contacts from People" is on.
 */
export function useRecipientSuggestions(): MailContact[] {
  const senders = useMailContacts();
  const contacts = useContactsStore((s) => s.contacts);
  const { lookInLocalAddressBooks } = useComposePreferences();

  return useMemo(() => {
    if (!lookInLocalAddressBooks) return senders;
    const byEmail = new Map<string, MailContact>();
    for (const c of contacts) {
      const email = c.email.trim().toLowerCase();
      if (email) byEmail.set(email, { id: c.id, name: c.name || email, email });
    }
    for (const s of senders) if (!byEmail.has(s.email)) byEmail.set(s.email, s);
    return Array.from(byEmail.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [senders, contacts, lookInLocalAddressBooks]);
}
