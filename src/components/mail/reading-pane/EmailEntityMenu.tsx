'use client';

import React, { useEffect, useMemo } from 'react';
import {
  AtSign,
  Check,
  Copy,
  ExternalLink,
  Mail,
  Search,
  UserPlus,
} from '@/components/ui/icons';
import { useComposeStore, useMailStore } from '@/stores';
import { useContactsStore } from '@/stores/useContactsStore';
import { useToastStore } from '@/stores/useToastStore';
import type { EmailEntityTarget } from '@/lib/linkifyEmailDom';

interface EmailEntityMenuProps {
  target: EmailEntityTarget;
  position: { x: number; y: number };
  onClose: () => void;
}

function guessNameFromEmail(email: string): string {
  const local = email.split('@')[0] || email;
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export function EmailEntityMenu({ target, position, onClose }: EmailEntityMenuProps) {
  const contacts = useContactsStore((s) => s.contacts);
  const addContact = useContactsStore((s) => s.addContact);
  const addToast = useToastStore((s) => s.addToast);

  const alreadyContact = useMemo(
    () =>
      target.kind === 'email' &&
      contacts.some((c) => c.email.toLowerCase() === target.value.toLowerCase()),
    [contacts, target]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onScroll = () => onClose();
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [onClose]);

  const menuWidth = 232;
  const menuHeight = target.kind === 'email' ? 210 : 128;
  const left = typeof window !== 'undefined'
    ? Math.max(8, Math.min(position.x, window.innerWidth - menuWidth - 8))
    : position.x;
  const top = typeof window !== 'undefined'
    ? Math.max(8, Math.min(position.y + 6, window.innerHeight - menuHeight - 8))
    : position.y;

  const handleSendMail = () => {
    const compose = useComposeStore.getState();
    compose.openNew();
    compose.updateFields({ to: target.value });
    onClose();
  };

  const handleAddContact = () => {
    if (alreadyContact) {
      addToast({ title: 'Already in contacts', description: target.value, type: 'info' });
      onClose();
      return;
    }
    addContact({
      name: guessNameFromEmail(target.value),
      email: target.value,
      starred: false,
      groups: [],
      source: 'mail',
    });
    addToast({ title: 'Added to contacts', description: target.value, type: 'success' });
    onClose();
  };

  const handleSearchMail = () => {
    useMailStore.getState().setSearchQuery(target.value);
    onClose();
  };

  const handleCopy = () => {
    void navigator.clipboard.writeText(target.value);
    addToast({
      title: target.kind === 'email' ? 'Email copied' : 'Link copied',
      description: target.value,
      type: 'success',
    });
    onClose();
  };

  const handleOpenLink = () => {
    window.open(target.value, '_blank', 'noopener,noreferrer');
    onClose();
  };

  const hostLabel = useMemo(() => {
    if (target.kind !== 'url') return '';
    try {
      return new URL(target.value).hostname;
    } catch {
      return target.value;
    }
  }, [target]);

  return (
    <>
      <div className="fixed inset-0 z-[65]" onMouseDown={onClose} />
      <div
        role="menu"
        style={{ left, top, width: menuWidth }}
        className="fixed z-[70] rounded-xl border border-line-strong bg-elevated shadow-2xl p-1.5 text-xs text-fg animate-in fade-in duration-100"
      >
        <div className="px-2.5 py-1.5 mb-1 border-b border-line flex items-center gap-2 min-w-0">
          {target.kind === 'email' ? (
            <AtSign className="w-3.5 h-3.5 text-accent-fg shrink-0" />
          ) : (
            <ExternalLink className="w-3.5 h-3.5 text-accent-fg shrink-0" />
          )}
          <div className="min-w-0">
            <div className="font-semibold text-fg truncate" title={target.value}>
              {target.kind === 'email' ? target.value : hostLabel}
            </div>
            {target.kind === 'url' && (
              <div className="text-[10px] text-fg-muted truncate" title={target.value}>
                {target.value}
              </div>
            )}
          </div>
        </div>

        {target.kind === 'email' ? (
          <div className="space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={handleSendMail}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-hover text-left cursor-pointer transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-accent-fg shrink-0" />
              <span>Send new mail</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleAddContact}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-hover text-left cursor-pointer transition-colors"
            >
              {alreadyContact ? (
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <UserPlus className="w-3.5 h-3.5 text-fg-muted shrink-0" />
              )}
              <span>{alreadyContact ? 'Saved in contacts' : 'Add to contacts'}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleSearchMail}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-hover text-left cursor-pointer transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-fg-muted shrink-0" />
              <span>Search emails</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleCopy}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-hover text-left cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-fg-muted shrink-0" />
              <span>Copy address</span>
            </button>
          </div>
        ) : (
          <div className="space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={handleOpenLink}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-hover text-left cursor-pointer transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-accent-fg shrink-0" />
              <span>Open link</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleCopy}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-hover text-left cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-fg-muted shrink-0" />
              <span>Copy link</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}
