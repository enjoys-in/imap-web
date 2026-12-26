'use client';

import React, { useId, useMemo, useState } from 'react';
import { Plus, Star, X } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS, SettingsCard } from '@/components/settings/ui';
import { extractAddresses } from '@/lib/notifications/mailAudience';
import { useContactsStore } from '@/stores/useContactsStore';
import { cn } from '@/lib/utils';
import type { NotificationCardProps } from './notificationOptions';

/** VIP addresses for the "VIP senders only" audience and for letting VIPs through quiet hours. */
export function VipSendersCard({ draft, setField }: NotificationCardProps) {
  const listId = useId();
  const [input, setInput] = useState('');
  const contacts = useContactsStore((s) => s.contacts);
  const vips = draft.vipSenders;

  const suggestions = useMemo(() => {
    const taken = new Set(vips);
    return contacts
      .filter((c) => c.email && !taken.has(c.email.toLowerCase()))
      .sort((a, b) => Number(Boolean(b.starred)) - Number(Boolean(a.starred)) || a.name.localeCompare(b.name));
  }, [contacts, vips]);

  const typed = extractAddresses(input)[0];
  const add = (address: string | undefined) => {
    if (!address) return;
    const next = address.trim().toLowerCase();
    if (!vips.includes(next)) setField('vipSenders', [...vips, next]);
    setInput('');
  };
  const remove = (address: string) => setField('vipSenders', vips.filter((v) => v !== address));
  const starred = suggestions.filter((c) => c.starred).slice(0, 6);

  return (
    <SettingsCard
      title="VIP senders"
      icon={Star}
      description="People whose mail matters most. Used by the “VIP senders only” banner option and by quiet hours."
    >
      <div className="space-y-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add(typed);
          }}
        >
          <input
            type="email"
            list={listId}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type an address or pick a contact"
            className={cn(SETTINGS_INPUT_CLASS, 'flex-1')}
          />
          <datalist id={listId}>
            {suggestions.map((c) => (
              <option key={c.id} value={c.email}>
                {c.name}
              </option>
            ))}
          </datalist>
          <button type="submit" disabled={!typed} className={SETTINGS_BUTTON_CLASS}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {starred.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
            <span>Starred contacts:</span>
            {starred.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => add(c.email)}
                className="px-2 py-0.5 rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-accent hover:text-accent-fg cursor-pointer"
              >
                + {c.name || c.email}
              </button>
            ))}
          </div>
        )}

        {vips.length === 0 ? (
          <p className="text-[0.6875rem] text-neutral-400">No VIP senders yet.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {vips.map((address) => (
              <span
                key={address}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full bg-accent/10 text-[0.6875rem] text-neutral-800 dark:text-neutral-200"
              >
                <Star className="w-3 h-3 text-amber-500" />
                <span>{address}</span>
                <button
                  type="button"
                  onClick={() => remove(address)}
                  aria-label={`Remove ${address}`}
                  className="p-0.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </SettingsCard>
  );
}
