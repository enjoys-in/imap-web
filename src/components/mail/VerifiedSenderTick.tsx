'use client';

import React from 'react';
import { getRegisteredFolder } from '@/lib/folders';
import { messageKey } from '@/lib/messageKey';
import { senderDomain } from '@/lib/senderLogo';
import { cn } from '@/lib/utils';
import { useVerifiedSendersStore } from '@/stores/useVerifiedSendersStore';
import type { MailMessage, MailMessageMetadata } from '@/types';

type TickMessage = Pick<MailMessage | MailMessageMetadata, 'id' | 'folderId' | 'fromAddress' | 'isVerifiedSender' | 'flags'>;

/** AirSend's IMAP server's read-only keyword for mail that passed DMARC at intake. */
const DMARC_PASS_KEYWORD = '$dmarcpass';

/**
 * Whether a message gets the verified tick: it passed DMARC (the From domain
 * publishes a DMARC record and a DKIM or SPF check passed, aligned with it;
 * strict when the record says adkim=s / aspf=s; the policy does not matter).
 * The verdict is AirSend's intake check (the $DmarcPass keyword) or the
 * server's own DKIM check when the message was opened. Never in Junk.
 */
export function useIsVerifiedSender(message: TickMessage | null | undefined): boolean {
  const opened = useVerifiedSendersStore((s) =>
    message ? s.keys.has(messageKey(message.folderId, message.id)) : false
  );
  if (!message || getRegisteredFolder(message.folderId)?.special === 'Junk') return false;
  return (
    Boolean(message.isVerifiedSender) ||
    Boolean(message.flags?.some((flag) => flag.toLowerCase() === DMARC_PASS_KEYWORD)) ||
    opened
  );
}

/** The blue tick next to a verified sender. */
export function VerifiedSenderTick({ message, className }: { message: TickMessage | null | undefined; className?: string }) {
  const verified = useIsVerifiedSender(message);
  if (!verified || !message) return null;
  const domain = senderDomain(message.fromAddress);
  const label = domain
    ? `Verified sender: this mail really comes from ${domain} (it passed the domain's DMARC check)`
    : "Verified sender: this mail passed its domain's DMARC check";
  return (
    <span role="img" aria-label={label} title={label} className={cn('inline-flex shrink-0 items-center text-[#1d9bf0]', className)}>
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
        <path d="M10.007 2.104a3 3 0 0 1 3.986 0l.851.757a1 1 0 0 0 .721.252l1.137-.06a3 3 0 0 1 3.098 2.6l.152 1.128a1 1 0 0 0 .37.664l.893.705a3 3 0 0 1 .693 3.926l-.594.97a1 1 0 0 0-.133.756l.231 1.115a3 3 0 0 1-1.993 3.452l-1.078.375a1 1 0 0 0-.588.493l-.509 1.018a3 3 0 0 1-3.746 1.364l-1.06-.42a1 1 0 0 0-.736 0l-1.06.42a3 3 0 0 1-3.746-1.364l-.509-1.018a1 1 0 0 0-.588-.493l-1.078-.375a3 3 0 0 1-1.993-3.452l.231-1.115a1 1 0 0 0-.133-.756l-.594-.97a3 3 0 0 1 .693-3.926l.893-.705a1 1 0 0 0 .37-.664l.152-1.128a3 3 0 0 1 3.098-2.6l1.137.06a1 1 0 0 0 .721-.252l.851-.757Z" />
        <path d="m8.5 12.25 2.25 2.25 4.75-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
