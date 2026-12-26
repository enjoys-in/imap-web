'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS, SettingsCard } from '@/components/settings/ui';
import { cn } from '@/lib/utils';

interface SenderListCardProps {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  entries: readonly string[];
  placeholder: string;
  addLabel: string;
  tone: 'danger' | 'safe';
  /** Returns false when the entry is not a valid address or domain. */
  onAdd: (entry: string) => boolean;
  onRemove: (entry: string) => void;
  children?: React.ReactNode;
}

/** An editable list of sender addresses / domains (blocked or safe). */
export function SenderListCard({
  title,
  description,
  icon,
  entries,
  placeholder,
  addLabel,
  tone,
  onAdd,
  onRemove,
  children,
}: SenderListCardProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = () => {
    if (!value.trim()) return;
    if (!onAdd(value)) {
      setError('Enter an email address (name@example.com) or a domain (@example.com).');
      return;
    }
    setValue('');
    setError(null);
  };

  return (
    <SettingsCard title={title} description={description} icon={icon}>
      <div className="space-y-1.5">
        <div className="flex gap-2">
          <input
            type="text"
            value={value}
            placeholder={placeholder}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            className={cn(SETTINGS_INPUT_CLASS, 'flex-1', error && 'border-red-500')}
          />
          <button type="button" onClick={handleAdd} disabled={!value.trim()} className={SETTINGS_BUTTON_CLASS}>
            <Plus className="w-3.5 h-3.5" />
            <span>{addLabel}</span>
          </button>
        </div>
        {error && <p className="text-[0.6875rem] text-red-600 dark:text-red-400">{error}</p>}
      </div>

      {entries.length === 0 ? (
        <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400">The list is empty.</p>
      ) : (
        <ul className="max-h-48 overflow-y-auto divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded">
          {entries.map((entry) => (
            <li key={entry} className="px-2 py-1.5 flex items-center justify-between hover:bg-neutral-50 dark:hover:bg-hover">
              <span
                className={cn(
                  'font-mono text-[0.6875rem]',
                  tone === 'danger' ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                )}
              >
                {entry}
              </span>
              <button
                type="button"
                onClick={() => onRemove(entry)}
                aria-label={`Remove ${entry}`}
                title="Remove"
                className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {children}
    </SettingsCard>
  );
}
