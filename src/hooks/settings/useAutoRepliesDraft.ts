'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAutoReplies, updateAutoReplies, type AutoReplySettings } from '@/lib/api/handlers/autoReplies';
import {
  browserTimeZoneName,
  defaultWindow,
  localPartsToMs,
  toLocalParts,
  toWallTime,
  type LocalDateTime,
} from '@/lib/autoReplySchedule';
import { useToastStore } from '@/stores/useToastStore';

export interface AutoReplyDraft {
  isEnabled: boolean;
  onlyDuringPeriod: boolean;
  start: LocalDateTime;
  end: LocalDateTime;
  onlyContacts: boolean;
  replyOutsideOrg: boolean;
  messageText: string;
  rateLimitDays: number;
}

function toDraft(s: AutoReplySettings): AutoReplyDraft {
  const fallback = defaultWindow();
  return {
    isEnabled: s.isEnabled,
    onlyDuringPeriod: s.onlyDuringPeriod,
    start: s.startTime ? toLocalParts(s.startTime) : fallback.start,
    end: s.endTime ? toLocalParts(s.endTime) : fallback.end,
    onlyContacts: s.onlyContacts,
    replyOutsideOrg: s.replyOutsideOrg,
    messageText: s.messageText,
    rateLimitDays: s.rateLimitDays ?? 1,
  };
}

/** Why the draft cannot be saved, or null. */
function validate(d: AutoReplyDraft): string | null {
  if (d.isEnabled && !d.messageText.trim()) return 'Write the reply message.';
  if (d.onlyDuringPeriod && !(localPartsToMs(d.end) > localPartsToMs(d.start))) return 'The end must be after the start.';
  return null;
}

/** Loads the signed-in account's automatic replies and edits them as a draft. */
export function useAutoRepliesDraft(accountEmail: string) {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const key = ['autoReplies', accountEmail];
  const query = useQuery({ queryKey: key, queryFn: () => getAutoReplies(accountEmail), enabled: Boolean(accountEmail) });

  const saved = useMemo(() => (query.data ? toDraft(query.data) : null), [query.data]);
  const [edits, setEdits] = useState<Partial<AutoReplyDraft>>({});
  const draft = saved ? { ...saved, ...edits } : null;
  const isDirty = Boolean(saved) && Object.keys(edits).some(
    (k) => JSON.stringify(edits[k as keyof AutoReplyDraft]) !== JSON.stringify(saved?.[k as keyof AutoReplyDraft])
  );
  const error = draft ? validate(draft) : null;

  const mutation = useMutation({
    mutationFn: (d: AutoReplyDraft) =>
      updateAutoReplies(accountEmail, {
        isEnabled: d.isEnabled,
        onlyDuringPeriod: d.onlyDuringPeriod,
        startTime: d.onlyDuringPeriod ? toWallTime(d.start) : null,
        endTime: d.onlyDuringPeriod ? toWallTime(d.end) : null,
        timeZone: browserTimeZoneName(),
        onlyContacts: d.onlyContacts,
        replyOutsideOrg: d.replyOutsideOrg,
        messageText: d.messageText,
        rateLimitDays: d.rateLimitDays,
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(key, result);
      setEdits({});
      addToast({
        title: 'Automatic replies saved',
        description: result.isEnabled ? 'Senders will get your automatic reply.' : 'Automatic replies are off.',
        type: 'success',
      });
    },
    onError: (err) =>
      addToast({ title: 'Could not save automatic replies', description: err instanceof Error ? err.message : undefined, type: 'error' }),
  });

  return {
    draft,
    isLoading: query.isLoading,
    loadError: query.error instanceof Error ? query.error.message : null,
    setField: <K extends keyof AutoReplyDraft>(field: K, value: AutoReplyDraft[K]) =>
      setEdits((prev) => ({ ...prev, [field]: value })),
    isDirty,
    error,
    isSaving: mutation.isPending,
    save: () => draft && !error && mutation.mutate(draft),
    discard: () => setEdits({}),
  };
}
