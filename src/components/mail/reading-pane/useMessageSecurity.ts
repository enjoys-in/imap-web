'use client';

import { useMemo, useState } from 'react';
import { useSecurityStore } from '@/stores/useSecurityStore';
import { useContactsStore } from '@/stores/useContactsStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { scanTrackingPixels, detectMessageCrypto } from '@/lib/trackingDetector';

/**
 * Remote-content and crypto state for one message. Remote images load when
 * the user allows them for this message, trusts the sender, or (with
 * "download inline images for verified contacts" on) the sender is a contact.
 */
export function useMessageSecurity(messageId: string | undefined, fromAddress: string | undefined, bodyHtml?: string, bodyText?: string) {
  const trustedSenders = useSecurityStore((s) => s.trustedImageSenders);
  const blockTrackingPixels = useSecurityStore((s) => s.blockTrackingPixels);
  const trustSender = useSecurityStore((s) => s.trustSender);
  const storedKeys = useSecurityStore((s) => s.keys);
  const contacts = useContactsStore((s) => s.contacts);
  const autoForContacts = useGeneralSettingsStore((s) => s.downloadInlineImages ?? true);
  // Remember the one message the user unblocked, so the choice doesn't leak to the next message.
  const [allowedId, setAllowedId] = useState<string | null>(null);

  const sender = (fromAddress || '').toLowerCase();
  const isSenderTrusted = Boolean(sender && trustedSenders.includes(sender));
  const isSenderContact = useMemo(
    () => Boolean(sender && contacts.some((c) => c.email?.toLowerCase() === sender)),
    [contacts, sender]
  );

  const allowImages =
    (Boolean(messageId) && allowedId === messageId) || isSenderTrusted || (autoForContacts && isSenderContact);

  const trackerInfo = useMemo(
    () => (blockTrackingPixels ? scanTrackingPixels(bodyHtml) : { count: 0, domains: [] as string[] }),
    [blockTrackingPixels, bodyHtml]
  );
  const cryptoStatus = useMemo(() => detectMessageCrypto(bodyText, bodyHtml), [bodyText, bodyHtml]);
  const hasKnownKey = useMemo(
    () => Boolean(sender && storedKeys.some((k) => k.email.toLowerCase() === sender)),
    [sender, storedKeys]
  );

  return {
    allowImages,
    trackerInfo,
    cryptoStatus,
    hasKnownKey,
    showBlockedContent: () => messageId && setAllowedId(messageId),
    alwaysTrustSender: () => {
      if (!fromAddress) return;
      trustSender(fromAddress);
      if (messageId) setAllowedId(messageId);
    },
  };
}
