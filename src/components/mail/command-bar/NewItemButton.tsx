'use client';

import React, { useCallback, useState } from 'react';
import { CalendarPlus, CheckSquare, ChevronDown, FileText, MailPlus } from '@/components/ui/icons';
import { ContextMenu, type ContextMenuItem } from '@/components/ui/ContextMenu';
import { useAlertStore, useComposeStore, useRightAppsStore, useToastStore } from '@/stores';
import { useQuickEventStore } from '@/stores/useQuickEventStore';

async function createTask(): Promise<void> {
  const title = await useAlertStore.getState().showPrompt({
    title: 'New task',
    description: 'Adds a task to your To Do list.',
    label: 'Task',
    placeholder: 'e.g. Send the invoice',
    confirmText: 'Add task',
  });
  if (!title?.trim()) return;
  useRightAppsStore.getState().addTodo(title.trim());
  useToastStore.getState().addToast({ title: 'Task added', description: title.trim(), type: 'success' });
}

function openNotes(): void {
  const apps = useRightAppsStore.getState();
  if (apps.activeApp !== 'notes') apps.toggleApp('notes');
}

export function NewItemButton() {
  const openNew = useComposeStore((s) => s.openNew);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);

  const items: ContextMenuItem[] = [
    { label: 'Mail', icon: MailPlus, onClick: openNew },
    { label: 'Event', icon: CalendarPlus, onClick: () => useQuickEventStore.getState().open() },
    { label: 'Task', icon: CheckSquare, onClick: () => void createTask() },
    { label: 'Note', icon: FileText, onClick: openNotes },
  ];

  const toggleMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.parentElement?.getBoundingClientRect();
    setMenu(rect ? { x: rect.left, y: rect.bottom + 4 } : null);
  };

  return (
    <div data-ui="new-mail-btn" className="flex h-7 mr-1 shrink-0 overflow-hidden rounded bg-accent text-white shadow-xs">
      <button type="button" onClick={openNew} title="Compose new email" className="px-2.5 flex items-center gap-1.5 font-medium text-white hover:bg-black/10 cursor-pointer">
        <MailPlus className="w-3.5 h-3.5" />
        <span>New mail</span>
      </button>
      <button
        type="button"
        onClick={toggleMenu}
        aria-haspopup="menu"
        aria-label="New event, task or note"
        title="New event, task or note"
        className="px-1.5 flex items-center border-l border-current/25 text-white hover:bg-black/10 cursor-pointer"
      >
        <ChevronDown className="w-3 h-3" />
      </button>
      {menu && <ContextMenu x={menu.x} y={menu.y} items={items} onClose={closeMenu} />}
    </div>
  );
}
