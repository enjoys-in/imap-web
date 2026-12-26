'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { listThreads } from '@/lib/api/handlers/threads';
import { getRegisteredFolder } from '@/lib/folders';
import { EmailStreamEventType } from '@/lib/api/handlers/stream';
import { useEmailEventListener } from '@/hooks/useEmailStream';

/** Messages threaded per request; matches the newest part of the folder the list shows. */
const THREAD_WINDOW = 500;

/**
 * Message id (`msg-<uid>`) → server conversation id for the newest messages
 * of a folder. The server threads with what the mail server offers (native
 * thread ids, RFC 5256 THREAD, or full References headers), which is better
 * than grouping the loaded rows alone. Empty while loading or when off.
 */
export function useServerThreadIds(folderId: string | undefined, enabled: boolean): ReadonlyMap<string, string> {
  const path = folderId ? getRegisteredFolder(folderId)?.fullName : undefined;
  const active = enabled && Boolean(path);
  const queryClient = useQueryClient();

  const { data } = useQuery<ReadonlyMap<string, string>>({
    queryKey: ['server-threads', path],
    enabled: active,
    staleTime: 30_000,
    queryFn: async () => {
      const ids = new Map<string, string>();
      if (!path) return ids;
      const listing = await listThreads(path, { limit: 100, window: THREAD_WINDOW });
      for (const thread of listing?.threads ?? []) {
        if (thread.uids.length < 2) continue;
        for (const ref of thread.uids) {
          if (ref.folder === path) ids.set(`msg-${ref.uid}`, thread.threadId);
        }
      }
      return ids;
    },
  });

  const refresh = (eventPath: string) => {
    if (active && eventPath === path) void queryClient.invalidateQueries({ queryKey: ['server-threads', path] });
  };
  useEmailEventListener(EmailStreamEventType.MAILBOX_CHANGE, (event) => refresh(event.path));
  useEmailEventListener(EmailStreamEventType.MAILBOX_EXPUNGE, (event) => refresh(event.path));

  return data ?? EMPTY;
}

const EMPTY: ReadonlyMap<string, string> = new Map();
