'use client';

import React, { useState, useRef, useMemo } from 'react';
import { formatAddress, parseAddress, splitAddresses } from '@/lib/compose/addressList';
import { BimiAvatar } from '@/components/ui/BimiAvatar';
import { EditableRecipientChip } from './EditableRecipientChip';
import { useRecipientSuggestions } from './useRecipientSuggestions';

export interface Recipient {
  id: string;
  name: string;
  email: string;
}

export function parseRecipientText(raw: string): Recipient[] {
  if (!raw || !raw.trim()) return [];
  return splitAddresses(raw).map((part, index) => {
    if (/<[^<>]+>$/.test(part)) {
      const { name, email } = parseAddress(part);
      return { id: `rec-${index}-${email}`, name: name || email, email };
    }
    const emailMatch = part.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
    return {
      id: `rec-${index}-${part}`,
      name: part.includes('@') ? part.split('@')[0].trim() : part,
      email: emailMatch ? emailMatch[0] : part,
    };
  });
}

const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;

/**
 * The addresses in typed or pasted text ("a@x.com, b@y.com", "Name <a@x.com>",
 * or addresses on separate lines); any part that isn't an address stays as text.
 */
export function takeAddresses(text: string): { found: { name: string; email: string }[]; rest: string } {
  const found: { name: string; email: string }[] = [];
  const rest: string[] = [];
  for (const entry of splitAddresses(text)) {
    const part = entry.trim();
    if (!part) continue;
    const angle = part.match(/^(.*?)\s*<([^<>]+)>$/);
    if (angle && EMAIL.test(angle[2].trim())) {
      found.push({ name: angle[1].replace(/^"|"$/g, '').trim(), email: angle[2].trim() });
      continue;
    }
    const words = part.split(/\s+/);
    if (words.every((word) => EMAIL.test(word))) {
      for (const word of words) found.push({ name: '', email: word });
      continue;
    }
    rest.push(part);
  }
  return { found, rest: rest.join(', ') };
}

export function serializeRecipients(recipients: Recipient[]): string {
  return recipients.map((r) => formatAddress(r.name, r.email)).join(', ');
}

interface RecipientChipInputProps {
  label: string;
  value: string;
  onChange: (serialized: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function RecipientChipInput({
  label,
  value,
  onChange,
  placeholder = 'Add recipients...',
  autoFocus = false,
}: RecipientChipInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const contacts = useRecipientSuggestions();
  const recipients = useMemo(() => parseRecipientText(value), [value]);

  const addRecipient = (name: string, email: string) => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return;
    if (recipients.some((r) => r.email.toLowerCase() === trimmedEmail.toLowerCase())) {
      setInputValue('');
      return;
    }
    const updated = [...recipients, { id: `rec-${Date.now()}`, name: name.trim() || trimmedEmail, email: trimmedEmail }];
    onChange(serializeRecipients(updated));
    setInputValue('');
    setShowSuggestions(false);
  };

  /** Adds every new address at once (one change), skipping those already there. */
  const addMany = (items: { name: string; email: string }[]) => {
    const seen = new Set(recipients.map((r) => r.email.toLowerCase()));
    const added: Recipient[] = [];
    for (const { name, email } of items) {
      const key = email.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      added.push({ id: `rec-${Date.now()}-${added.length}`, name: name || email.split('@')[0], email });
    }
    if (added.length) onChange(serializeRecipients([...recipients, ...added]));
  };

  /** Turns the addresses in the box into chips; whatever isn't an address stays typed. */
  const commitText = (text: string): boolean => {
    const { found, rest } = takeAddresses(text);
    if (found.length === 0) return false;
    addMany(found);
    setInputValue(rest);
    setShowSuggestions(false);
    return true;
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    const el = e.currentTarget;
    const start = el.selectionStart ?? inputValue.length;
    const end = el.selectionEnd ?? inputValue.length;
    const next = inputValue.slice(0, start) + pasted + inputValue.slice(end);
    if (takeAddresses(next).found.length === 0) return;
    e.preventDefault();
    commitText(next);
  };

  const removeRecipient = (index: number) => {
    const updated = recipients.filter((_, i) => i !== index);
    onChange(serializeRecipients(updated));
  };

  const handleUpdateRecipient = (index: number, updatedItem: { name: string; email: string }) => {
    const updated = [...recipients];
    updated[index] = { ...updated[index], ...updatedItem };
    onChange(serializeRecipients(updated));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === ' ' && EMAIL.test(inputValue.trim())) {
      // A finished address followed by a space becomes a chip.
      e.preventDefault();
      commitText(inputValue);
    } else if ((e.key === 'Enter' || e.key === ',' || e.key === ';') && inputValue.trim()) {
      e.preventDefault();
      const match = inputValue.match(/^(.*?)\s*<([^>]+)>$/);
      if (match) {
        addRecipient(match[1], match[2]);
      } else {
        addRecipient(inputValue.split('@')[0], inputValue);
      }
    } else if (e.key === 'Backspace' && !inputValue && recipients.length > 0) {
      removeRecipient(recipients.length - 1);
    }
  };

  const filteredSuggestions = contacts.filter((s) => {
    const q = inputValue.toLowerCase().trim();
    if (!q) return false;
    return s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
  });

  return (
    <div className="relative flex flex-wrap items-center gap-1.5 py-1 text-xs select-none">
      <span className="w-10 text-neutral-500 font-medium shrink-0">{label}</span>

      {/* Recipient Chips with Hover Profile & Click-to-Edit */}
      {recipients.map((rec, idx) => (
        <EditableRecipientChip
          key={rec.id}
          recipient={rec}
          onUpdate={(updated) => handleUpdateRecipient(idx, updated)}
          onRemove={() => removeRecipient(idx)}
        />
      ))}

      {/* Input Field for Typing Next Recipient */}
      <div className="flex-1 min-w-[130px] relative">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          autoFocus={autoFocus}
          onChange={(e) => {
            setInputValue(e.target.value);
            setShowSuggestions(true);
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={(e) => {
            // Leaving the box turns the addresses typed or pasted into chips.
            commitText(e.currentTarget.value);
            setTimeout(() => setShowSuggestions(false), 200);
          }}
          placeholder={recipients.length === 0 ? placeholder : ''}
          className="w-full bg-transparent focus:outline-none text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 text-xs"
        />

        {/* Contact Suggestions Dropdown */}
        {showSuggestions && filteredSuggestions.length > 0 && (
          <div className="absolute left-0 top-full mt-1 w-64 bg-white dark:bg-elevated border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-xl py-1 z-50">
            {filteredSuggestions.map((s) => (
              <button
                key={s.email}
                type="button"
                onMouseDown={(e) => {
                  // Keeps the focus in the box, so its blur doesn't also commit the half-typed text.
                  e.preventDefault();
                  addRecipient(s.name, s.email);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-neutral-100 dark:hover:bg-hover flex items-center gap-2 cursor-pointer transition-colors"
              >
                <BimiAvatar name={s.name} email={s.email} size="sm" className="w-5 h-5 text-[0.625rem]" />
                <div className="flex-1 min-w-0">
                  <div className="truncate font-medium text-neutral-800 dark:text-neutral-200">{s.name}</div>
                  <div className="truncate text-[0.625rem] text-neutral-400">{s.email}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
