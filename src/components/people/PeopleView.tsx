'use client';

import React, { useState, useRef, useMemo } from 'react';
import {
  Users, Mail, Plus, Search, Upload, Download, RefreshCw, Star,
  Phone, Building2, Cake, Trash2, Edit2, GitMerge, FolderPlus
} from '@/components/ui/icons';
import { Avatar } from '@/components/ui/avatar';
import { useMailContacts } from '@/hooks/useMailContacts';
import { useContactsStore } from '@/stores/useContactsStore';
import { useComposeStore } from '@/stores/useComposeStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  syncCardDavContacts,
  pushCardDavContact,
  updateCardDavContact,
  deleteCardDavContact,
} from '@/lib/api/handlers/contacts';
import { parseVCardText, downloadVCardFile, type ContactRecord } from '@/lib/vcard';
import { ContactFormModal } from './ContactFormModal';
import { cn } from '@/lib/utils';

type ViewFilter = 'all' | 'starred' | 'birthdays' | 'mail' | string;

export function PeopleView() {
  const mailContacts = useMailContacts();
  const contacts = useContactsStore((s) => s.contacts);
  const groups = useContactsStore((s) => s.groups);
  const lastSyncMessage = useContactsStore((s) => s.lastSyncMessage);
  const addContact = useContactsStore((s) => s.addContact);
  const updateContact = useContactsStore((s) => s.updateContact);
  const deleteContact = useContactsStore((s) => s.deleteContact);
  const toggleStar = useContactsStore((s) => s.toggleStar);
  const addGroup = useContactsStore((s) => s.addGroup);
  const importContacts = useContactsStore((s) => s.importContacts);
  const mergeDuplicates = useContactsStore((s) => s.mergeDuplicates);
  const setSyncMeta = useContactsStore((s) => s.setSyncMeta);

  const openNew = useComposeStore((s) => s.openNew);
  const updateFields = useComposeStore((s) => s.updateFields);
  const addToast = useToastStore((s) => s.addToast);

  const [filter, setFilter] = useState<ViewFilter>('all');
  const [search, setSearch] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [modalTarget, setModalTarget] = useState<ContactRecord | null | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement>(null);

  const combinedContacts = useMemo<ContactRecord[]>(() => {
    const map = new Map<string, ContactRecord>();
    for (const c of contacts) map.set(c.email.toLowerCase(), c);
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
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, mailContacts]);

  const currentMonth = new Date().getMonth() + 1;
  const filtered = combinedContacts.filter((c) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!`${c.name} ${c.email} ${c.company || ''} ${c.phone || ''}`.toLowerCase().includes(q)) return false;
    }
    if (filter === 'starred') return Boolean(c.starred);
    if (filter === 'mail') return c.source === 'mail';
    if (filter === 'birthdays') {
      if (!c.birthday) return false;
      const m = Number.parseInt(c.birthday.split('-')[1] || '0', 10);
      return m === currentMonth;
    }
    if (filter !== 'all') return c.groups.includes(filter);
    return true;
  });

  const handleSendEmail = (email: string) => {
    openNew();
    setTimeout(() => updateFields({ to: email }), 10);
  };

  const handleSyncCardDav = async () => {
    setIsSyncing(true);
    try {
      const res = await syncCardDavContacts();
      if (res.contacts.length) importContacts(res.contacts);
      setSyncMeta(res.message);
      addToast({ title: res.supported ? 'CardDAV Synced' : 'Local Address Book', description: res.message, type: res.supported ? 'success' : 'info' });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleImportVcf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const parsed = parseVCardText(await file.text());
    const { added, updated } = importContacts(parsed);
    addToast({ title: 'vCard Imported', description: `Added ${added}, updated ${updated} contacts.`, type: 'success' });
  };

  const handleSaveModal = async (data: Omit<ContactRecord, 'id' | 'updatedAt'>) => {
    if (modalTarget && modalTarget.source !== 'mail') {
      updateContact(modalTarget.id, data);
      const updated = { ...modalTarget, ...data };
      const synced = await updateCardDavContact(updated);
      addToast({
        title: 'Contact updated',
        description: synced ? 'Updated locally and on CalDev.' : 'Updated locally.',
        type: 'success',
      });
    } else {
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
    }
    setModalTarget(undefined);
  };

  const handleMerge = () => {
    const removed = mergeDuplicates();
    addToast({
      title: removed ? 'Duplicates merged' : 'No duplicates found',
      description: removed ? `Merged ${removed} duplicate entries.` : 'Every email address is unique.',
      type: 'info',
    });
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full bg-white dark:bg-neutral-900 overflow-hidden text-xs">
      {/* Sidebar Filters & Groups */}
      <aside className="w-full md:w-56 border-b md:border-b-0 md:border-r border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#161616] p-3 flex flex-col gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setModalTarget(null)}
          className="h-8 px-3 rounded-lg bg-[#0078d4] hover:bg-[#106ebe] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Contact</span>
        </button>

        <nav className="space-y-0.5 pt-1">
          {[
            { id: 'all', label: `All Contacts (${combinedContacts.length})`, icon: Users },
            { id: 'starred', label: 'Starred', icon: Star },
            { id: 'birthdays', label: 'Birthdays this month', icon: Cake },
            { id: 'mail', label: 'From Mail Headers', icon: Mail },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={cn(
                'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left cursor-pointer transition-colors',
                filter === id ? 'bg-[#c7e0f4]/60 text-[#0078d4] font-semibold dark:bg-neutral-800 dark:text-white' : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60'
              )}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-1">
          <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Groups</span>
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setFilter(g)}
              className={cn(
                'w-full flex items-center justify-between px-2.5 py-1 rounded-md text-left cursor-pointer',
                filter === g ? 'bg-[#c7e0f4]/60 text-[#0078d4] font-semibold dark:bg-neutral-800 dark:text-white' : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60'
              )}
            >
              <span className="truncate">{g}</span>
              <span className="text-[10px] text-neutral-400">{combinedContacts.filter((c) => c.groups.includes(g)).length}</span>
            </button>
          ))}
          <div className="flex gap-1 pt-1">
            <input
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="New group"
              className="flex-1 h-7 px-2 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#222222] text-[11px]"
            />
            <button
              type="button"
              onClick={() => { addGroup(newGroupName); setNewGroupName(''); }}
              className="px-2 h-7 rounded border border-neutral-300 dark:border-neutral-700 hover:border-[#0078d4] cursor-pointer"
              title="Add group"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="h-12 border-b border-neutral-200 dark:border-neutral-800 px-4 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 flex-1 min-w-[180px] max-w-md">
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts by name, email, company..."
              className="flex-1 bg-transparent text-xs focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button type="button" onClick={handleSyncCardDav} disabled={isSyncing} className="h-7 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 hover:border-[#0078d4] flex items-center gap-1 cursor-pointer">
              <RefreshCw className={cn('w-3 h-3', isSyncing && 'animate-spin')} />
              <span>Sync CardDAV</span>
            </button>
            <button type="button" onClick={handleMerge} className="h-7 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 hover:border-[#0078d4] flex items-center gap-1 cursor-pointer" title="Merge duplicates">
              <GitMerge className="w-3 h-3" />
              <span className="hidden sm:inline">Merge</span>
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className="h-7 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 hover:border-[#0078d4] flex items-center gap-1 cursor-pointer">
              <Upload className="w-3 h-3" />
              <span className="hidden sm:inline">Import .vcf</span>
            </button>
            <button type="button" onClick={() => downloadVCardFile(combinedContacts)} className="h-7 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 hover:border-[#0078d4] flex items-center gap-1 cursor-pointer">
              <Download className="w-3 h-3" />
              <span className="hidden sm:inline">Export .vcf</span>
            </button>
            <input ref={fileRef} type="file" accept=".vcf,text/vcard" onChange={handleImportVcf} className="hidden" />
          </div>
        </div>

        {lastSyncMessage && (
          <div className="px-4 py-1.5 text-[11px] bg-neutral-50 dark:bg-[#1a1a1a] border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
            {lastSyncMessage}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 max-w-5xl">
          {filtered.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-neutral-400">
              No contacts match this view. Add a contact, sync CardDAV, or import a .vcf file.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((c) => (
                <div key={c.id} className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 flex flex-col justify-between gap-2 hover:border-[#0078d4] transition-colors">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Avatar name={c.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="font-bold text-neutral-900 dark:text-white truncate">{c.name}</h4>
                        <button type="button" onClick={() => c.source !== 'mail' ? toggleStar(c.id) : addContact({ ...c, starred: true })} className="text-neutral-400 hover:text-amber-500 cursor-pointer shrink-0">
                          <Star className={cn('w-3.5 h-3.5', c.starred && 'fill-amber-400 text-amber-500')} />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 text-neutral-500 truncate mt-0.5"><Mail className="w-3 h-3 shrink-0" /><span className="truncate">{c.email}</span></div>
                      {c.phone && <div className="flex items-center gap-1.5 text-neutral-500 truncate mt-0.5"><Phone className="w-3 h-3 shrink-0" /><span>{c.phone}</span></div>}
                      {c.company && <div className="flex items-center gap-1.5 text-neutral-500 truncate mt-0.5"><Building2 className="w-3 h-3 shrink-0" /><span className="truncate">{c.company}</span></div>}
                      {c.birthday && <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 mt-0.5"><Cake className="w-3 h-3 shrink-0" /><span>{c.birthday}</span></div>}
                    </div>
                  </div>

                  {c.groups.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {c.groups.map((g) => (
                        <span key={g} className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-700/70 text-neutral-600 dark:text-neutral-300">{g}</span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1.5 border-t border-neutral-200/70 dark:border-neutral-700/60">
                    <button type="button" onClick={() => handleSendEmail(c.email)} className="px-2.5 py-1 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded text-[11px] font-semibold cursor-pointer">
                      Send Email
                    </button>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setModalTarget(c)} className="p-1 text-neutral-400 hover:text-neutral-800 dark:hover:text-white cursor-pointer" title="Edit">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {c.source !== 'mail' && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteContact(c.id);
                            void deleteCardDavContact(c.id);
                          }}
                          className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {modalTarget !== undefined && (
        <ContactFormModal
          initial={modalTarget}
          availableGroups={groups}
          onSave={handleSaveModal}
          onClose={() => setModalTarget(undefined)}
        />
      )}
    </div>
  );
}
