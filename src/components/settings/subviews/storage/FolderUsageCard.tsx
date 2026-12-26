'use client';

import React, { useState } from 'react';
import { Folder, Trash2 } from '@/components/ui/icons';
import { useFolders } from '@/hooks/useEmailsQuery';
import { useFolderStore, useMailStore, useToastStore } from '@/stores';
import { SETTINGS_BUTTON_CLASS, SettingsCard } from '@/components/settings/ui';

/** Message counts per folder, with Empty for Trash and Junk (asks for a second click). */
export function FolderUsageCard({ accountId }: { accountId: string }) {
  const { data: folders = [], isLoading } = useFolders(accountId);
  const emptyFolder = useMailStore((s) => s.emptyFolder);
  const addToast = useToastStore((s) => s.addToast);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [emptyingId, setEmptyingId] = useState<string | null>(null);

  const handleEmpty = async (folderId: string, name: string) => {
    setConfirmId(null);
    setEmptyingId(folderId);
    const res = await emptyFolder(folderId);
    setEmptyingId(null);
    if (res.success) void useFolderStore.getState().syncFolders(accountId);
    addToast(
      res.success
        ? { title: 'Folder emptied', description: res.message || `${name} is empty.`, type: 'success' }
        : { title: `Could not empty ${name}`, description: res.message, type: 'error' }
    );
  };

  return (
    <SettingsCard title="Folders" icon={Folder} description="Emptying Trash or Junk deletes those messages for good.">
      {isLoading && <div className="h-16 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />}
      {!isLoading && folders.length === 0 && <p className="text-neutral-500">No folders to show.</p>}
      {folders.map((f) => {
        const canEmpty = (f.special === 'Trash' || f.special === 'Junk') && f.totalCount > 0;
        return (
          <div key={f.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="font-medium text-neutral-800 dark:text-neutral-200 block truncate">{f.displayName}</span>
              <span className="text-[0.6875rem] text-neutral-500">
                {f.totalCount.toLocaleString()} {f.totalCount === 1 ? 'message' : 'messages'}
                {f.unreadCount > 0 ? ` · ${f.unreadCount.toLocaleString()} unread` : ''}
              </span>
            </div>
            {canEmpty && (
              <button
                type="button"
                disabled={emptyingId === f.id}
                onClick={() => (confirmId === f.id ? void handleEmpty(f.id, f.displayName) : setConfirmId(f.id))}
                onBlur={() => setConfirmId((id) => (id === f.id ? null : id))}
                className={`${SETTINGS_BUTTON_CLASS} text-red-600 dark:text-red-400`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{emptyingId === f.id ? 'Emptying…' : confirmId === f.id ? 'Click again to delete' : 'Empty'}</span>
              </button>
            )}
          </div>
        );
      })}
    </SettingsCard>
  );
}
