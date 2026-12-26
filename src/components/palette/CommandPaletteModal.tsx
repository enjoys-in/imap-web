'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, Mail, Inbox, FileText, Settings, Sun, RefreshCw,
  Calendar, CheckSquare, HardDrive, Palette, Layers, Users, Bookmark, Clock
} from '@/components/ui/icons';
import { useMailStore, useComposeStore, useToastStore, useUiStore } from '@/stores';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useContactsStore } from '@/stores/useContactsStore';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { useOutboxStore } from '@/stores/useOutboxStore';
import { DESIGN_STYLE_PRESETS, THEME_PRESETS } from '@/lib/themes';
import { cn } from '@/lib/utils';

interface CommandItem {
  id: string;
  category: 'Navigation' | 'Settings' | 'Actions' | 'Styles' | 'Themes' | 'Emails' | 'Contacts' | 'Folders';
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  action: () => void;
}

export function CommandPaletteModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const fetchEmails = useMailStore((s) => s.fetchEmails);
  const localEmails = useMailStore((s) => s.localEmails);
  const setSelectedMail = useMailStore((s) => s.setSelectedMail);
  const setSearchQuery = useMailStore((s) => s.setSearchQuery);
  const contacts = useContactsStore((s) => s.contacts);
  const savedSearches = useInboxWorkflowStore((s) => s.savedSearches);
  const openQueues = useOutboxStore((s) => s.openModal);
  const openNew = useComposeStore((s) => s.openNew);
  const updateCompose = useComposeStore((s) => s.updateFields);
  const addToast = useToastStore((s) => s.addToast);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const setTheme = useUiStore((s) => s.setTheme);
  const updateGeneral = useGeneralSettingsStore((s) => s.updateSettings);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const styleCommands: CommandItem[] = DESIGN_STYLE_PRESETS.map((style) => ({
    id: `style-${style.id}`,
    category: 'Styles',
    title: `Look / Style: ${style.label}`,
    subtitle: style.subtitle,
    icon: Layers,
    action: () => {
      const gs = useGeneralSettingsStore.getState();
      const isDark = document.documentElement.classList.contains('dark');
      if (gs.matchStylePalette) {
        updateGeneral({
          designStyle: style.id,
          colorTheme: isDark ? style.recommendedDarkTheme : style.recommendedLightTheme,
          accentColor: style.accentHex,
          headerTheme: style.recommendedHeaderTheme,
          surfaceEffect: style.recommendedSurface,
        });
      } else {
        updateGeneral({ designStyle: style.id });
      }
      addToast({ title: `Style: ${style.label}`, description: style.subtitle, type: 'info' });
    },
  }));

  const themeCommands: CommandItem[] = THEME_PRESETS.map((preset) => ({
    id: `theme-${preset.id}`,
    category: 'Themes',
    title: `Theme: ${preset.label}`,
    subtitle: `${preset.description} · ${preset.isDark ? 'Dark' : 'Light'}`,
    icon: Palette,
    action: () => {
      updateGeneral({ colorTheme: preset.id, accentColor: preset.accentDefault });
      if (useUiStore.getState().theme !== 'scheduled') {
        setTheme(preset.isDark ? 'dark' : 'light');
      }
      addToast({ title: `Theme: ${preset.label}`, description: preset.description, type: 'info' });
    },
  }));

  const emailCommands: CommandItem[] = query.trim().length >= 2
    ? localEmails.slice(0, 60).filter((m) =>
        `${m.subject} ${m.fromName} ${m.fromAddress}`.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 6).map((m) => ({
        id: `mail-${m.id}`,
        category: 'Emails',
        title: m.subject || '(No subject)',
        subtitle: `${m.fromName || m.fromAddress}`,
        icon: Mail,
        action: () => { setSelectedMail(m.id); router.push('/mail'); },
      }))
    : [];

  const contactCommands: CommandItem[] = contacts.slice(0, 30).map((c) => ({
    id: `contact-${c.id}`,
    category: 'Contacts',
    title: c.name,
    subtitle: c.email,
    icon: Users,
    action: () => { openNew(); setTimeout(() => updateCompose({ to: c.email }), 10); },
  }));

  const smartFolderCommands: CommandItem[] = savedSearches.map((sf) => ({
    id: `sf-${sf.id}`,
    category: 'Folders',
    title: `Smart Folder: ${sf.name}`,
    subtitle: sf.query,
    icon: Bookmark,
    action: () => { setSearchQuery(sf.query); router.push('/mail'); },
  }));

  const commands: CommandItem[] = [
    { id: 'new-mail', category: 'Actions', title: 'New Message', subtitle: 'Compose a new email', icon: Mail, action: () => openNew() },
    { id: 'sync-mail', category: 'Actions', title: 'Sync Mailbox', subtitle: 'Fetch latest messages from IMAP', icon: RefreshCw, action: () => { fetchEmails(); addToast({ title: 'Synced', description: 'Folder refreshed', type: 'success' }); } },
    { id: 'open-scheduled', category: 'Actions', title: 'Scheduled Sends & Outbox', subtitle: 'Manage delayed or offline queued emails', icon: Clock, action: () => openQueues('scheduled') },
    { id: 'toggle-theme', category: 'Actions', title: 'Toggle Theme', subtitle: 'Switch light / dark mode', icon: Sun, action: () => toggleTheme() },
    { id: 'nav-inbox', category: 'Navigation', title: 'Inbox', subtitle: 'Go to Inbox', icon: Inbox, action: () => { router.push('/mail/u/0#inbox'); } },
    { id: 'nav-people', category: 'Navigation', title: 'People & Contacts', subtitle: 'CardDAV & local address book', icon: Users, action: () => router.push('/people') },
    { id: 'nav-files', category: 'Navigation', title: 'Cloud Files', subtitle: 'Mail attachments & storage hub', icon: HardDrive, action: () => router.push('/files') },
    { id: 'nav-cal', category: 'Navigation', title: 'Calendar', subtitle: 'Schedules & appointments', icon: Calendar, action: () => router.push('/calendar') },
    { id: 'nav-todo', category: 'Navigation', title: 'To Do', subtitle: 'Task lists & deadlines', icon: CheckSquare, action: () => router.push('/todo') },
    { id: 'nav-notes', category: 'Navigation', title: 'Notes', subtitle: 'Sticky notes & scratchpads', icon: FileText, action: () => router.push('/notes') },
    { id: 'set-appearance', category: 'Settings', title: 'Appearance & Themes', subtitle: 'Look/Style, themes, accents & density', icon: Palette, action: () => router.push('/settings/general/appearance') },
    { id: 'set-storage', category: 'Settings', title: 'Storage & Quota', subtitle: 'Manage IMAP quota', icon: HardDrive, action: () => router.push('/settings/accounts/storage') },
    { id: 'set-accounts', category: 'Settings', title: 'Account Settings', subtitle: 'Manage credentials & server', icon: Settings, action: () => router.push('/settings/accounts') },
    ...smartFolderCommands,
    ...emailCommands,
    ...contactCommands,
    ...styleCommands,
    ...themeCommands,
  ];

  const filtered = commands.filter((c) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return c.title.toLowerCase().includes(q) || (c.subtitle && c.subtitle.toLowerCase().includes(q));
  });

  const handleSelect = (cmd: CommandItem) => {
    setIsOpen(false);
    cmd.action();
  };

  const handleKeyNavigation = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filtered.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + (filtered.length || 1)) % (filtered.length || 1));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      handleSelect(filtered[selectedIndex]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/50 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={() => setIsOpen(false)} />
      <div className="relative w-full max-w-lg bg-white dark:bg-[#202020] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-2xl overflow-hidden z-10 text-neutral-800 dark:text-neutral-200">
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <Search className="w-4 h-4 text-neutral-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKeyNavigation}
            placeholder="Type a command or jump to feature (Ctrl+K)..."
            className="flex-1 bg-transparent text-sm focus:outline-none text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400"
          />
          <kbd className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-neutral-100 dark:bg-neutral-800 text-neutral-400 border border-neutral-300 dark:border-neutral-700">ESC</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto py-1 text-xs">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-neutral-400">No commands found</div>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => handleSelect(cmd)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={cn(
                    'w-full px-3.5 py-2 text-left flex items-center justify-between cursor-pointer transition-colors',
                    isSelected ? 'bg-[#0078d4]/10 dark:bg-[#0078d4]/20 text-[#0078d4] dark:text-blue-300' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800/80'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={cn('w-4 h-4 shrink-0', isSelected ? 'text-[#0078d4]' : 'text-neutral-400')} />
                    <div className="truncate">
                      <div className="font-medium text-neutral-900 dark:text-neutral-100">{cmd.title}</div>
                      {cmd.subtitle && <div className="text-[11px] text-neutral-400 truncate">{cmd.subtitle}</div>}
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-semibold text-neutral-400 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0 ml-2">
                    {cmd.category}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
