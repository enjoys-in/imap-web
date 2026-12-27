'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { emailsApi } from '@/lib/api';
import { getRegisteredFolder } from '@/lib/folders';
import { EmailStreamEventType } from '@/lib/api/handlers/stream';
import { useEmailEventListener } from '@/hooks/useEmailStream';
import { useMailStore, type MailSortDirection, type MailSortField } from '@/stores/useMailStore';
import type { MailMessageMetadata } from '@/types';

/** How many messages a non-date sort shows: the top of the whole folder, sorted by the server. */
const SORTED_LIMIT = 200;

/**
 * Sorting by sender, subject or size needs the whole folder, not just the
 * pages loaded so far. For those sorts this asks the server (UID SORT where
 * supported) and returns its top messages; for the default newest-first sort
 * it returns null and the list keeps using the loaded pages.
 */
export function useServerSortedEmails(
  folderId: string | undefined,
  field: MailSortField,
  direction: MailSortDirection
): MailMessageMetadata[] | null {
  const enabled = Boolean(folderId) && !(field === 'date' && direction === 'desc');
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ['emails-sorted', folderId, field, direction] as const, [folderId, field, direction]);

  const { data } = useQuery<MailMessageMetadata[]>({
    queryKey,
    enabled,
    staleTime: 30_000,
    queryFn: () => {
      const folder = folderId ? getRegisteredFolder(folderId) : undefined;
      if (!folder) return Promise.resolve([]);
      return emailsApi.getEmailsMetadata(folder, folder.accountId || undefined, 1, SORTED_LIMIT, {
        sort: field,
        order: direction,
      });
    },
  });

  // Refresh when the server reports changes to this folder.
  const refresh = () => {
    if (enabled) void queryClient.invalidateQueries({ queryKey: ['emails-sorted', folderId] });
  };
  const path = folderId ? getRegisteredFolder(folderId)?.fullName : undefined;
  useEmailEventListener(EmailStreamEventType.MAILBOX_CHANGE, (event) => {
    if (event.path === path) refresh();
  });
  useEmailEventListener(EmailStreamEventType.MAILBOX_EXPUNGE, (event) => {
    if (event.path === path) refresh();
  });

  // Sorted rows can be ones the store never loaded, so flag changes are applied to them here.
  useEmailEventListener(EmailStreamEventType.MESSAGE_FLAGS, (event) => {
    if (!enabled || event.path !== path || !event.uid || !event.flags) return;
    const id = `msg-${event.uid}`;
    const patch = { isRead: event.flags.includes('\\Seen'), isFlagged: event.flags.includes('\\Flagged'), flags: event.flags };
    queryClient.setQueriesData<MailMessageMetadata[]>({ queryKey: ['emails-sorted', folderId] }, (rows) =>
      rows?.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  });

  // Local edits: flags change optimistically in the store, and deleted or
  // moved messages disappear from it; mirror both onto the sorted rows.
  const localEmails = useMailStore((s) => s.localEmails);
  const local = useMemo(() => {
    const inFolder = localEmails.filter((m) => m.folderId === folderId);
    return { byId: new Map(inFolder.map((m) => [m.id, m])), count: inFolder.length };
  }, [localEmails, folderId]);
  const lastCount = useRef(local.count);
  useEffect(() => {
    if (local.count < lastCount.current) refresh();
    lastCount.current = local.count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local.count]);

  return useMemo(() => {
    if (!enabled || !data) return null;
    return data.map((row) => {
      const current = local.byId.get(row.id);
      return current ? { ...row, ...current } : row;
    });
  }, [enabled, data, local]);
}
