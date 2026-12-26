'use client';

import React, { useState } from 'react';
import { X, Save } from '@/components/ui/icons';
import type { ContactRecord } from '@/lib/vcard';

interface ContactFormModalProps {
  initial?: ContactRecord | null;
  availableGroups: string[];
  onSave: (data: Omit<ContactRecord, 'id' | 'updatedAt'>) => void;
  onClose: () => void;
}

export function ContactFormModal({
  initial,
  availableGroups,
  onSave,
  onClose,
}: ContactFormModalProps) {
  const [name, setName] = useState(initial?.name || '');
  const [email, setEmail] = useState(initial?.email || '');
  const [phone, setPhone] = useState(initial?.phone || '');
  const [company, setCompany] = useState(initial?.company || '');
  const [birthday, setBirthday] = useState(initial?.birthday || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [groups, setGroups] = useState<string[]>(initial?.groups || []);

  const toggleGroup = (g: string) => {
    setGroups((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    onSave({
      name: name.trim() || email.trim().split('@')[0],
      email: email.trim().toLowerCase(),
      phone: phone.trim() || undefined,
      company: company.trim() || undefined,
      birthday: birthday || undefined,
      notes: notes.trim() || undefined,
      groups,
      starred: initial?.starred,
      source: initial?.source || 'local',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#202020] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-2xl overflow-hidden text-xs">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
            {initial ? 'Edit Contact' : 'New Contact'}
          </h3>
          <button type="button" onClick={onClose} className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-500 mb-1">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#282828]" />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Email *</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex@company.com" className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#282828]" />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 0100" className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#282828]" />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Company</label>
              <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="AirSend" className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#282828]" />
            </div>
          </div>

          <div>
            <label className="block text-neutral-500 mb-1">Birthday</label>
            <input type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#282828]" />
          </div>

          <div>
            <label className="block text-neutral-500 mb-1">Groups</label>
            <div className="flex flex-wrap gap-1.5">
              {availableGroups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGroup(g)}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-colors ${
                    groups.includes(g)
                      ? 'bg-[#0078d4] border-[#0078d4] text-white'
                      : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-neutral-500 mb-1">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full p-2 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#282828]" />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <button type="button" onClick={onClose} className="h-8 px-3 rounded border border-neutral-300 dark:border-neutral-700 cursor-pointer">Cancel</button>
            <button type="submit" className="h-8 px-4 rounded bg-[#0078d4] hover:bg-[#106ebe] text-white font-semibold flex items-center gap-1.5 cursor-pointer">
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
