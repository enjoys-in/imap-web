'use client';

import React, { useSyncExternalStore } from 'react';
import { ArrowRight, X } from '@/components/ui/icons';
import { AirSendMark } from '@/components/brand/AirSendLogo';
import { useConfig } from '@/components/providers/ConfigProvider';

export const DEFAULT_ANNOUNCEMENT = {
  text: 'AirSend has a new home at airsend.in: mail, calendar, meetings and files in one place.',
  ctaLabel: 'Visit airsend.in',
  ctaUrl: 'https://airsend.in',
};

const STORAGE_PREFIX = 'airsend:announcement-dismissed:';

/** A short, stable key per message, so a new announcement shows again after an old one was dismissed. */
function messageKey(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return STORAGE_PREFIX + (hash >>> 0).toString(36);
}

const DISMISS_EVENT = 'airsend:announcement-dismissed';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(DISMISS_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(DISMISS_EVENT, onChange);
  };
}

/** Dismissals for this visit, for when localStorage is unavailable (private mode, blocked storage). */
const dismissedThisVisit = new Set<string>();

function isDismissed(key: string): boolean {
  if (dismissedThisVisit.has(key)) return true;
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/**
 * A site-wide announcement strip above the header. Its text and link come from
 * config.js (ANNOUNCEMENT_* env vars on Vercel); ANNOUNCEMENT_ENABLED=false hides it.
 * Dismissing it hides that message in this browser until the text changes.
 */
export function AnnouncementBanner() {
  const config = useConfig();
  const enabled = config.announcementEnabled !== false;
  const text = config.announcementText || DEFAULT_ANNOUNCEMENT.text;
  const ctaLabel = config.announcementCtaLabel || DEFAULT_ANNOUNCEMENT.ctaLabel;
  const ctaUrl = config.announcementCtaUrl || DEFAULT_ANNOUNCEMENT.ctaUrl;
  const key = messageKey(text);

  // Treated as dismissed on the server: whether it was is only known in the browser.
  const dismissed = useSyncExternalStore(subscribe, () => isDismissed(key), () => true);

  if (!enabled || dismissed) return null;

  const dismiss = () => {
    dismissedThisVisit.add(key);
    try {
      localStorage.setItem(key, '1');
    } catch {
      /* storage unavailable: hidden for this visit only */
    }
    window.dispatchEvent(new Event(DISMISS_EVENT));
  };

  return (
    <div
      role="region"
      aria-label="Announcement"
      className="relative flex items-center justify-center gap-3 shrink-0 min-h-9 pl-10 pr-10 py-1.5 bg-accent text-accent-fg text-[0.8125rem] font-semibold select-none animate-in slide-in-from-top-1 fade-in duration-200"
    >
      <AirSendMark className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 shadow-sm" />

      <span className="truncate sm:whitespace-normal text-center">{text}</span>

      <a
        href={ctaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden sm:inline-flex items-center gap-1 shrink-0 px-3 py-1 rounded-md bg-white text-accent text-xs font-bold shadow-sm hover:bg-white/90 transition-colors"
      >
        {ctaLabel}
        <ArrowRight className="w-3.5 h-3.5" />
      </a>

      <button
        type="button"
        onClick={dismiss}
        title="Dismiss announcement"
        aria-label="Dismiss announcement"
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-accent-fg/80 hover:text-accent-fg hover:bg-white/15 transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
