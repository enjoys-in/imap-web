'use client';

import React, { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * The AirSend app icon (public/icon.svg, the favicon and PWA icon): a white
 * paper plane on a blue tile that follows the accent colour. Vector, so it is
 * sharp at any size. Gradient ids are unique per instance, so several marks
 * on one page do not borrow each other's fills.
 */
export function AirSendMark({ className, title }: { className?: string; title?: string }) {
  const id = useId().replace(/:/g, '');
  const bg = `as-bg-${id}`;
  const plane = `as-plane-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: 'var(--accent, #0078d4)' }} />
          <stop offset="100%" stopColor="#003d73" />
        </linearGradient>
        <linearGradient id={plane} x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbeafe" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${bg})`} />
      <path d="M14 32L50 14L34 50L28 36L14 32Z" fill={`url(#${plane})`} />
      <path d="M28 36L50 14" stroke="#005a9e" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M28 36V44L33 39.5" fill="#bae6fd" />
    </svg>
  );
}
