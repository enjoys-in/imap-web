'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMailStore } from '@/stores';
import { emailsApi } from '@/lib/api';
import { findRow } from '@/lib/mailRows';
import { messageKey } from '@/lib/messageKey';
import type { MailMessage, MailMessageMetadata, MessageBody } from '@/types';

interface BodyState {
  id: string | null;
  body: MessageBody | null;
  error: boolean;
}

/**
 * The open message and its body. Uses the list copy when present, falls back
 * to the cache/server by id, and loads the body on demand.
 */
export function useReadingPaneMessage(currentId: string | null | undefined) {
  // Ids are only unique within a folder, so look the message up in the one it was opened from.
  const openedIn = useMailStore((s) => (s.selectedMailId === currentId ? s.selectedMailFolderId : null)) ?? undefined;
  const emailInStore = useMailStore((s) => findRow(s, currentId, openedIn));
  const [fallback, setFallback] = useState<{ id: string; email: MailMessage | null } | null>(null);
  const [bodyState, setBodyState] = useState<BodyState>({ id: null, body: null, error: false });
  const [reloadToken, setReloadToken] = useState(0);

  const fallbackEmail = fallback && fallback.id === currentId ? fallback.email : null;
  const email = (emailInStore || fallbackEmail || undefined) as MailMessage | MailMessageMetadata | undefined;
  const isResolving = Boolean(currentId && !emailInStore && (!fallback || fallback.id !== currentId));

  useEffect(() => {
    if (!currentId || emailInStore) return;
    let cancelled = false;
    emailsApi
      .getEmailById(currentId, openedIn)
      .then((found) => !cancelled && setFallback({ id: currentId, email: found }))
      .catch(() => !cancelled && setFallback({ id: currentId, email: null }));
    return () => {
      cancelled = true;
    };
  }, [currentId, openedIn, emailInStore]);

  const inlineHtml = email && 'bodyHtml' in email ? email.bodyHtml : undefined;
  const inlineText = email && 'bodyText' in email ? email.bodyText : undefined;
  const hasInlineBody = Boolean(inlineHtml || inlineText);
  const folderId = email?.folderId;
  const emailId = email?.id;
  const bodyKey = emailId ? messageKey(folderId ?? '', emailId) : null;

  useEffect(() => {
    if (!emailId || hasInlineBody) return;
    let cancelled = false;
    emailsApi
      .getEmailBody(emailId, folderId)
      .then((body) => !cancelled && setBodyState({ id: bodyKey, body, error: false }))
      .catch(() => !cancelled && setBodyState({ id: bodyKey, body: null, error: true }));
    return () => {
      cancelled = true;
    };
  }, [emailId, folderId, bodyKey, hasInlineBody, reloadToken]);

  const loaded = bodyState.id === bodyKey ? bodyState : null;
  const body: MessageBody | null = hasInlineBody ? { bodyHtml: inlineHtml, bodyText: inlineText } : loaded?.body ?? null;

  const cc = body?.headers?.cc;
  const shown = useMemo(() => (email && !email.cc && cc ? { ...email, cc } : email), [email, cc]);

  const retryBody = useCallback(() => {
    setBodyState({ id: null, body: null, error: false });
    setReloadToken((n) => n + 1);
  }, []);

  return {
    email: shown,
    /** Waiting for a message that isn't in the list yet. */
    isResolving,
    body,
    bodyHtml: body?.bodyHtml,
    bodyText: body?.bodyText,
    isBodyLoading: Boolean(emailId && !hasInlineBody && !loaded),
    bodyError: Boolean(loaded?.error),
    retryBody,
  };
}
