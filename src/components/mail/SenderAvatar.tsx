'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSession } from '@/components/providers/SessionProvider';
import { BimiAvatar } from '@/components/ui/BimiAvatar';
import { getRegisteredFolder } from '@/lib/folders';
import { getUserEmails } from '@/lib/recipientUtils';
import { senderDomain, senderLogo } from '@/lib/senderLogo';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

interface SenderAvatarProps {
  name: string;
  address: string;
  /** Folder of the message: in Junk no BIMI logo is loaded, as it comes from a server the sender chose. */
  folderId?: string;
  explicitLogo?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

interface Found {
  domain: string;
  bimi: boolean;
  logo: string | null;
}

/**
 * The sender's picture: the favicon of their domain, else its BIMI logo, else
 * initials. Your own mail always shows initials, and so does everything while
 * "Connected experiences" is off (Settings > Privacy and data).
 */
export function SenderAvatar({ name, address, folderId, explicitLogo, size, className }: SenderAvatarProps) {
  const { account, accounts } = useSession();
  const connectedServices = useGeneralSettingsStore((s) => s.connectedServices);
  const isOwn = useMemo(
    () => getUserEmails(account?.email, accounts).includes(address.trim().toLowerCase()),
    [account?.email, accounts, address]
  );
  const special = getRegisteredFolder(folderId)?.special;
  // A folder that is not known yet could be Junk.
  const bimi = special !== undefined && special !== 'Junk';
  const domain = connectedServices && !isOwn ? senderDomain(address) : null;
  const [found, setFound] = useState<Found | null>(null);

  useEffect(() => {
    if (!domain) return;
    let cancelled = false;
    void senderLogo(domain, { bimi }).then((logo) => {
      if (!cancelled) setFound({ domain, bimi, logo });
    });
    return () => {
      cancelled = true;
    };
  }, [domain, bimi]);

  const logo = found && found.domain === domain && found.bimi === bimi ? found.logo : null;
  return (
    <BimiAvatar
      name={name || address}
      email={address}
      loadedLogo={logo ?? undefined}
      explicitLogo={bimi && !isOwn ? explicitLogo : undefined}
      size={size}
      className={className}
    />
  );
}
