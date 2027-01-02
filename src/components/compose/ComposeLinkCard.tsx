'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, ExternalLink, Globe, X } from '@/components/ui/icons';
import { getLinkPreview } from '@/lib/api/handlers/linkPreview';
import { unlink } from '@/lib/compose/autoLink';

const OPEN_DELAY = 350;
const CLOSE_DELAY = 200;
const WIDTH = 320;
const MARGIN = 8;

interface Target {
  anchor: HTMLAnchorElement;
  url: string;
  style: React.CSSProperties;
}

function placeUnder(anchor: HTMLElement): React.CSSProperties {
  const rect = anchor.getBoundingClientRect();
  const left = Math.max(MARGIN, Math.min(rect.left, window.innerWidth - WIDTH - MARGIN));
  const below = window.innerHeight - rect.bottom;
  // Opens above the link when there's little room under it.
  return below < 260 && rect.top > below
    ? { left, bottom: window.innerHeight - rect.top, paddingBottom: 6 }
    : { left, top: rect.bottom, paddingTop: 6 };
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

function PreviewBody({ url }: { url: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['link-preview', url],
    queryFn: () => getLinkPreview(url),
    staleTime: 60 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: false,
  });
  const [imageFailed, setImageFailed] = useState(false);
  const host = hostOf(url);

  if (isLoading) {
    return (
      <div className="p-3 space-y-2" aria-busy="true">
        <div className="h-3 w-24 rounded bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
        <div className="h-3.5 w-full rounded bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
        <div className="h-3 w-3/4 rounded bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
      </div>
    );
  }

  return (
    <>
      {data?.image && !imageFailed && (
        // eslint-disable-next-line @next/next/no-img-element -- a remote page's preview image
        <img
          src={data.image}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="w-full h-36 object-cover border-b border-neutral-200 dark:border-neutral-800"
        />
      )}
      <div className="p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
          <Globe className="w-3 h-3 shrink-0" />
          <span className="truncate">{data?.siteName || host}</span>
        </div>
        {data?.title && (
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2">{data.title}</div>
        )}
        {data?.description && (
          <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">{data.description}</p>
        )}
        <div className="text-[0.6875rem] text-accent-fg truncate" title={url}>
          {url}
        </div>
      </div>
    </>
  );
}

/**
 * Hovering a web link in the compose body shows its page's card (Open Graph
 * title, description and image, fetched in the background and cached), with
 * Open, Copy and Remove link.
 */
export function ComposeLinkCard({ getEditor, onChange }: { getEditor: () => HTMLElement | null; onChange: () => void }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [copied, setCopied] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const el = getEditor();
    if (!el) return;
    const clear = () => {
      if (openTimer.current) clearTimeout(openTimer.current);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
    const scheduleClose = () => {
      if (openTimer.current) clearTimeout(openTimer.current);
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = setTimeout(() => {
        current.current = null;
        setTarget(null);
      }, CLOSE_DELAY);
    };
    const onOver = (e: MouseEvent) => {
      const anchor = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || !el.contains(anchor) || !/^https?:/i.test(anchor.getAttribute('href') ?? '')) return;
      clear();
      if (current.current === anchor) return;
      openTimer.current = setTimeout(() => {
        current.current = anchor;
        setCopied(false);
        setTarget({ anchor, url: anchor.href, style: placeUnder(anchor) });
      }, OPEN_DELAY);
    };
    const onOut = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href]')) scheduleClose();
    };
    const onScroll = () => {
      clear();
      current.current = null;
      setTarget(null);
    };
    el.addEventListener('mouseover', onOver);
    el.addEventListener('mouseout', onOut);
    el.addEventListener('scroll', onScroll);
    el.addEventListener('keydown', onScroll);
    return () => {
      clear();
      el.removeEventListener('mouseover', onOver);
      el.removeEventListener('mouseout', onOut);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('keydown', onScroll);
    };
  }, [getEditor]);

  if (!target || typeof document === 'undefined') return null;

  const keepOpen = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  const close = () => {
    current.current = null;
    setTarget(null);
  };
  const handleCopy = () => {
    void navigator.clipboard?.writeText(target.url);
    setCopied(true);
  };
  const handleRemove = () => {
    unlink(target.anchor);
    onChange();
    close();
  };

  const button =
    'flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 rounded text-[0.6875rem] bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 cursor-pointer transition-colors';

  return createPortal(
    <div
      style={{ ...target.style, width: WIDTH }}
      className="fixed z-[70]"
      onMouseEnter={keepOpen}
      onMouseLeave={() => {
        if (closeTimer.current) clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(close, CLOSE_DELAY);
      }}
      // The editor keeps its caret and selection while the card is used.
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-elevated shadow-2xl animate-in fade-in duration-100">
        <PreviewBody url={target.url} />
        <div className="flex items-center gap-1 px-3 pb-3">
          <a href={target.url} target="_blank" rel="noopener noreferrer" className={button}>
            <ExternalLink className="w-3 h-3" />
            <span>Open</span>
          </a>
          <button type="button" onClick={handleCopy} className={button}>
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button type="button" onClick={handleRemove} className={button}>
            <X className="w-3 h-3" />
            <span>Remove link</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
