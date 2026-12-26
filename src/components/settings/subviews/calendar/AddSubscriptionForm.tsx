'use client';

import React, { useState } from 'react';
import { Plus } from '@/components/ui/icons';
import type { NewSubscriptionInput } from '@/lib/api/handlers/calendarAdmin';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS, SettingsSelect } from '@/components/settings/ui';

const INTERVALS = [
  { value: 900, label: 'Every 15 minutes' },
  { value: 3600, label: 'Every hour' },
  { value: 21600, label: 'Every 6 hours' },
  { value: 86400, label: 'Once a day' },
] as const;

interface AddSubscriptionFormProps {
  isAdding: boolean;
  onAdd: (input: NewSubscriptionInput) => Promise<unknown>;
}

/** Subscribe to an .ics / webcal feed (Google, Outlook, holidays, sports…). */
export function AddSubscriptionForm({ isAdding, onAdd }: AddSubscriptionFormProps) {
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [syncInterval, setSyncInterval] = useState<number>(3600);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const source = url.trim();
    if (!/^(https?|webcal):\/\//i.test(source)) return;
    try {
      await onAdd({ source_url: source, display_name: name.trim() || undefined, sync_interval: syncInterval });
      setUrl('');
      setName('');
    } catch {
      // The hook already reported the error.
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 sm:grid-cols-[1fr_12rem] gap-2">
      <input
        type="url"
        required
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://… or webcal://… calendar address (.ics)"
        aria-label="Calendar feed address"
        pattern="(https?|webcal)://.+"
        className={`${SETTINGS_INPUT_CLASS} sm:col-span-2`}
      />
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name (optional)"
        aria-label="Calendar name"
        className={SETTINGS_INPUT_CLASS}
      />
      <SettingsSelect value={syncInterval} options={INTERVALS} onChange={setSyncInterval} className="w-full" />
      <div className="sm:col-span-2 flex justify-end">
        <button type="submit" disabled={isAdding} className={SETTINGS_BUTTON_CLASS}>
          <Plus className="w-3.5 h-3.5" />
          <span>{isAdding ? 'Subscribing…' : 'Subscribe'}</span>
        </button>
      </div>
    </form>
  );
}
