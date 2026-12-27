'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Mail,
  Phone,
  Building2,
  Star,
  RefreshCw,
  Plus,
  ExternalLink,
} from '@/components/ui/icons';
import { Avatar } from '@/components/ui/avatar';
import { useComposeStore } from '@/stores/useComposeStore';
import { useContactsStore } from '@/stores/useContactsStore';
import { useToastStore } from '@/stores/useToastStore';
import { useMailContacts } from '@/hooks/useMailContacts';
import { syncCardDavContacts, pushCardDavContact } from '@/lib/api/handlers/contacts';
import { ContactFormModal } from '@/components/people/ContactFormModal';
import type { ContactRecord } from '@/lib/vcard';
import { cn } from '@/lib/utils';

export function RightAppsContacts() {
  const [query, setQuery] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const openNew = useComposeStore((s) => s.openNew);
  const updateFields = useComposeStore((s) => s.updateFields);
  const addToast = useToastStore((s) => s.addToast);

  const storedContacts = useContactsStore((s) => s.contacts);
  const groups = useContactsStore((s) => s.groups);
  const addContact = useContactsStore((s) => s.addContact);
  const toggleStar = useContactsStore((s) => s.toggleStar);
  const deleteContact = useContactsStore((s) => s.deleteContact);
  const importContacts = useContactsStore((s) => s.importContacts);
  const setSyncMeta = useContactsStore((s) => s.setSyncMeta);

  const mailContacts = useMailContacts();

  const combinedContacts = useMemo<ContactRecord[]>(() => {
    const map = new Map<string, ContactRecord>();
    for (const c of storedContacts) {
      map.set(c.email.toLowerCase(), c);
    }
    for (const mc of mailContacts) {
      const key = mc.email.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: `mail-${mc.id}`,
          name: mc.name,
          email: key,
          groups: [],
          source: 'mail',
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (Boolean(a.starred) !== Boolean(b.starred)) return a.starred ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [storedContacts, mailContacts]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q
        ? combinedContacts.filter((c) =>
            `${c.name} ${c.email} ${c.company || ''} ${c.phone || ''}`.toLowerCase().includes(q)
          )
        : combinedContacts,
    [combinedContacts, q]
  );

  const handleSendEmail = (email: string) => {
    openNew();
    setTimeout(() => {
      updateFields({ to: email });
    }, 10);
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const res = await syncCardDavContacts();
      if (res.contacts.length) importContacts(res.contacts);
      setSyncMeta(res.message);
      addToast({
        title: res.supported ? 'CardDAV Synced' : 'Local Address Book',
        description: res.message,
        type: res.supported ? 'success' : 'info',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddSave = async (data: Omit<ContactRecord, 'id' | 'updatedAt'>) => {
    const created = addContact(data);
    const serverId = await pushCardDavContact(created);
    if (serverId) {
      deleteContact(created.id);
      importContacts([{ ...created, id: serverId, source: 'carddav' }]);
    }
    addToast({
      title: 'Contact added',
      description: serverId ? 'Saved locally and synced to CalDev.' : 'Saved to local address book.',
      type: 'success',
    });
    setIsAddOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-xs text-neutral-800 dark:text-neutral-200">
      {/* Search & Quick Actions Header */}
      <div className="p-2.5 border-b border-neutral-200/80 dark:border-neutral-800/80 space-y-2 shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contacts..."
            className="w-full h-7 pl-8 pr-2 rounded border border-neutral-300/80 dark:border-neutral-700/80 bg-white/75 dark:bg-canvas/75 text-xs focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-center justify-between gap-1 text-[0.6875rem]">
          <span className="text-neutral-500 dark:text-neutral-400 font-medium">
            {filtered.length} contact{filtered.length === 1 ? '' : 's'}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="h-6 px-2 rounded border border-neutral-300/80 dark:border-neutral-700/80 bg-white/60 dark:bg-elevated/60 hover:border-accent flex items-center gap-1 cursor-pointer transition-colors"
              title="Add new contact"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSync()}
              disabled={isSyncing}
              className="h-6 px-2 rounded border border-neutral-300/80 dark:border-neutral-700/80 bg-white/60 dark:bg-elevated/60 hover:border-accent flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
              title="Sync CardDAV / CalDev contacts"
            >
              <RefreshCw className={cn('w-3 h-3', isSyncing && 'animate-spin')} />
            </button>
            <Link
              href="/people"
              className="h-6 px-2 rounded border border-neutral-300/80 dark:border-neutral-700/80 bg-white/60 dark:bg-elevated/60 hover:border-accent flex items-center gap-1 transition-colors"
              title="Open full People & Contacts view"
            >
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Contacts List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {filtered.map((contact) => (
          <div
            key={contact.id}
            className="p-2.5 rounded-lg border border-neutral-200/80 dark:border-neutral-800/80 bg-white/60 dark:bg-elevated/60 hover:border-accent transition-colors shadow-2xs space-y-1.5"
          >
            <div className="flex items-center gap-2.5">
              <Avatar name={contact.name} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <h4 className="font-bold text-xs text-neutral-900 dark:text-white truncate">
                    {contact.name}
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      contact.source === 'mail'
                        ? addContact({ ...contact, starred: true })
                        : toggleStar(contact.id)
                    }
                    className="text-neutral-400 hover:text-amber-500 cursor-pointer shrink-0"
                    title={contact.starred ? 'Unstar contact' : 'Star contact'}
                  >
                    <Star
                      className={cn(
                        'w-3.5 h-3.5',
                        contact.starred && 'fill-amber-400 text-amber-500'
                      )}
                    />
                  </button>
                </div>
                {contact.groups.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {contact.groups.slice(0, 2).map((g) => (
                      <span
                        key={g}
                        className="text-[0.6rem] px-1.5 py-0.2 rounded bg-neutral-200/70 dark:bg-neutral-700/70 text-neutral-600 dark:text-neutral-300"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 space-y-1 pt-1 border-t border-neutral-200/60 dark:border-neutral-800/70">
              <div className="flex items-center gap-1.5 truncate">
                <Mail className="w-3 h-3 text-neutral-400 shrink-0" />
                <span className="truncate">{contact.email}</span>
              </div>
              {contact.phone && (
                <div className="flex items-center gap-1.5 truncate">
                  <Phone className="w-3 h-3 text-neutral-400 shrink-0" />
                  <span className="truncate">{contact.phone}</span>
                </div>
              )}
              {contact.company && (
                <div className="flex items-center gap-1.5 truncate">
                  <Building2 className="w-3 h-3 text-neutral-400 shrink-0" />
                  <span className="truncate">{contact.company}</span>
                </div>
              )}
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => handleSendEmail(contact.email)}
                className="px-2.5 py-1 bg-accent hover:bg-accent-hover text-white rounded text-[0.6875rem] font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
              >
                <Mail className="w-3 h-3" />
                <span>Send Email</span>
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="h-32 flex flex-col items-center justify-center text-neutral-400 text-center px-3">
            <p>No contacts found</p>
            <p className="text-[0.6875rem] mt-1">
              Click Add or Sync to populate your contacts.
            </p>
          </div>
        )}
      </div>

      {isAddOpen && (
        <ContactFormModal
          initial={null}
          availableGroups={groups}
          onSave={handleAddSave}
          onClose={() => setIsAddOpen(false)}
        />
      )}
    </div>
  );
}
