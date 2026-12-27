'use client';

import React from 'react';

/**
 * Minimal isometric dashed-wireframe open inbox cube with gently floating
 * mail chips and one subtle accent unread dot, adapting cleanly to light & dark modes.
 */
export function HyperboxInboxIllustration({ className = 'w-40 h-32' }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 180 144" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        {/* Soft oval ground shadow */}
        <ellipse
          cx="90"
          cy="126"
          rx="48"
          ry="8"
          className="fill-black/[0.08] dark:fill-black/50"
        />

        {/* Isometric open box back interior */}
        <path
          d="M90 54L134 74L90 94L46 74L90 54Z"
          className="fill-neutral-200/70 dark:fill-[#1d1d22]"
        />

        {/* Left box face */}
        <path
          d="M46 74L90 94V124L46 104V74Z"
          className="fill-white/80 dark:fill-[#222227] stroke-neutral-400/70 dark:stroke-[#46464f]"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          strokeLinejoin="round"
        />

        {/* Right box face */}
        <path
          d="M134 74L90 94V124L134 104V74Z"
          className="fill-neutral-100/80 dark:fill-[#1b1b20] stroke-neutral-400/70 dark:stroke-[#46464f]"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          strokeLinejoin="round"
        />

        {/* Top open flaps (dashed isometric wireframe) */}
        <path
          d="M46 74L90 54L134 74"
          className="stroke-neutral-400/60 dark:stroke-[#46464f]"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <path
          d="M90 54V72"
          className="stroke-neutral-400/40 dark:stroke-[#3a3a42]"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Floating mail chip 3 (back / lower) */}
        <g className="animate-float-slow" style={{ animationDelay: '0.6s', animationDuration: '5.5s' }}>
          <rect
            x="64"
            y="48"
            width="52"
            height="16"
            rx="4"
            className="fill-white/95 dark:fill-[#26262c] stroke-neutral-300 dark:stroke-[#3f3f48]"
            strokeWidth="1"
          />
          <circle cx="72" cy="56" r="3" className="fill-neutral-300 dark:fill-[#4a4a55]" />
          <rect x="79" y="53" width="24" height="2.2" rx="1.1" className="fill-neutral-300 dark:fill-[#4a4a55]" />
          <rect x="79" y="57.2" width="16" height="2" rx="1" className="fill-neutral-200 dark:fill-[#383842]" />
        </g>

        {/* Floating mail chip 2 (middle) */}
        <g className="animate-float-slow" style={{ animationDelay: '0.25s', animationDuration: '5s' }}>
          <rect
            x="56"
            y="30"
            width="60"
            height="18"
            rx="4.5"
            className="fill-white dark:fill-[#2c2c33] stroke-neutral-300 dark:stroke-[#464652]"
            strokeWidth="1"
          />
          <circle cx="65" cy="39" r="3.5" className="fill-neutral-300 dark:fill-[#555563]" />
          <rect x="73" y="35.6" width="30" height="2.4" rx="1.2" className="fill-neutral-400/70 dark:fill-[#686878]" />
          <rect x="73" y="40.2" width="20" height="2" rx="1" className="fill-neutral-200 dark:fill-[#3f3f4a]" />
        </g>

        {/* Floating mail chip 1 (front / unread with accent dot) */}
        <g className="animate-float-slow" style={{ animationDuration: '4.5s' }}>
          <rect
            x="62"
            y="10"
            width="64"
            height="20"
            rx="5"
            className="fill-white dark:fill-[#32323b] stroke-neutral-300 dark:stroke-[#525260]"
            strokeWidth="1.1"
          />
          <circle cx="71.5" cy="20" r="3.8" className="fill-neutral-300 dark:fill-[#626273]" />
          <rect x="80" y="16.2" width="29" height="2.6" rx="1.3" className="fill-neutral-700/75 dark:fill-[#d4d4dc]" />
          <rect x="80" y="21.4" width="21" height="2.2" rx="1.1" className="fill-neutral-300 dark:fill-[#4d4d5b]" />
          {/* Single subtle unread dot in active theme accent */}
          <circle cx="117.5" cy="17.5" r="2.6" fill="var(--accent)" />
        </g>
      </svg>
    </div>
  );
}
