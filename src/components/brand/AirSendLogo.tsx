'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

/** AirSend's logo as airsend.in publishes it (its BIMI logo); the favicon and app icons are made from it. */
export const AIRSEND_LOGO_URL = 'https://airsend.in/logo.svg';
/** The same logo, shipped with the app (public/icon.svg), for when airsend.in cannot be reached (offline). */
const LOCAL_LOGO_URL = '/icon.svg';

/**
 * The AirSend logo, the same everywhere: the header, sign-in and About. Its
 * tile is square; the corners are rounded here.
 */
export function AirSendMark({ className, title }: { className?: string; title?: string }) {
  const [src, setSrc] = useState(AIRSEND_LOGO_URL);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a remote SVG with a local fallback, no optimisation needed
    <img
      src={src}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setSrc(LOCAL_LOGO_URL)}
      className={cn('shrink-0 rounded-[22%] object-cover select-none', className)}
    />
  );
}
