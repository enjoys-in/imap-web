'use client';

import React from 'react';
import { ShieldAlert, ShieldCheck, Lock } from '@/components/ui/icons';
import type { MessageCryptoStatus } from '@/lib/trackingDetector';

interface ReadingPaneSecurityBannerProps {
  onShowBlockedContent: () => void;
  onAlwaysTrustSender?: () => void;
  senderAddress?: string;
  isContentAllowed: boolean;
  trackerCount?: number;
  trackerDomains?: string[];
  cryptoStatus?: MessageCryptoStatus;
  hasKnownKey?: boolean;
}

export function ReadingPaneSecurityBanner({
  onShowBlockedContent,
  onAlwaysTrustSender,
  senderAddress,
  isContentAllowed,
  trackerCount = 0,
  trackerDomains = [],
  cryptoStatus = 'none',
  hasKnownKey = false,
}: ReadingPaneSecurityBannerProps) {
  return (
    <>
      {cryptoStatus !== 'none' && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900 px-4 py-1.5 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
          {cryptoStatus === 'pgp-encrypted' ? (
            <Lock className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="font-medium">
            {cryptoStatus === 'pgp-encrypted' && 'OpenPGP encrypted message detected.'}
            {cryptoStatus === 'pgp-signed' &&
              (hasKnownKey
                ? 'OpenPGP signed message — sender public key is stored in your local trust vault.'
                : 'OpenPGP signed message — import the sender public key in Privacy settings to track trust.')}
            {cryptoStatus === 'smime' && 'S/MIME signed/encrypted payload detected.'}
          </span>
        </div>
      )}

      {!isContentAllowed && (
        <div className="bg-[#fff8e5] dark:bg-[#2a1d00] border-b border-[#fed888] dark:border-[#553a00] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7a4e00] dark:text-amber-200 transition-colors">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-[#b87600] dark:text-amber-400 shrink-0" />
            <span className="font-medium">
              Remote images blocked for privacy
              {trackerCount > 0 && (
                <>
                  {' '}· <strong>{trackerCount}</strong> tracking pixel{trackerCount === 1 ? '' : 's'} detected
                  {trackerDomains.length > 0 && ` (${trackerDomains.slice(0, 2).join(', ')})`}
                </>
              )}
              .
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onShowBlockedContent}
              className="px-2.5 py-1 bg-white hover:bg-neutral-50 text-[#7a4e00] border border-[#fed888] dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:text-amber-200 dark:border-amber-700 rounded font-medium transition-colors cursor-pointer shadow-2xs"
            >
              Show once
            </button>
            {onAlwaysTrustSender && senderAddress && (
              <button
                type="button"
                onClick={onAlwaysTrustSender}
                className="px-2.5 py-1 bg-amber-700 hover:bg-amber-800 text-white rounded font-medium transition-colors cursor-pointer shadow-2xs"
              >
                Always trust sender
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
