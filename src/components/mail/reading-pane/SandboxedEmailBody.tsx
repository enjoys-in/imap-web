'use client';

import React, { useMemo, useEffect, useRef, useState } from 'react';
import { sanitizeEmailHtml } from '@/lib/sanitizeHtml';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { normalizeFontChoice, frameFont, resolveEffectiveFont, getThemePreset } from '@/lib/themes';
import { Sun, Moon } from '@/components/ui/icons';
import { extractEntityFromAnchor, linkifyEmailDom, type EmailEntityTarget } from '@/lib/linkifyEmailDom';
import { EmailEntityMenu } from './EmailEntityMenu';

interface SandboxedEmailBodyProps {
  bodyHtml?: string;
  bodyText?: string;
  allowExternalImages?: boolean;
  canvasLight?: boolean;
  onToggleCanvas?: () => void;
  /** Text zoom for this message, 1 = default. */
  zoom?: number;
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function SandboxedEmailBody({
  bodyHtml,
  bodyText,
  allowExternalImages = false,
  canvasLight = false,
  onToggleCanvas,
  zoom = 1,
}: SandboxedEmailBodyProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [entityMenu, setEntityMenu] = useState<{ target: EmailEntityTarget; position: { x: number; y: number } } | null>(null);
  const { isDark: themeIsDark, preset, accentTokens } = useResolvedTheme();
  const smartDarkInvert = useGeneralSettingsStore((s) => s.smartDarkInvert ?? true);
  const fontFamily = useGeneralSettingsStore((s) => normalizeFontChoice(s.fontFamily));
  const customFontFamily = useGeneralSettingsStore((s) => s.customFontFamily || '');
  const designStyle = useGeneralSettingsStore((s) => s.designStyle || 'default');
  const fontSize = useGeneralSettingsStore((s) => s.fontSize || 'medium');
  // The local toggle follows the parent's canvas setting until the user flips it here.
  const [localInvert, setLocalInvert] = useState<{ source: boolean; value: boolean }>({ source: canvasLight, value: canvasLight });
  const invertLight = localInvert.source === canvasLight ? localInvert.value : canvasLight;
  const handleToggle = () => {
    if (onToggleCanvas) {
      onToggleCanvas();
    } else {
      setLocalInvert({ source: canvasLight, value: !invertLight });
    }
  };

  const effectiveDarkDefault = themeIsDark && smartDarkInvert;
  const isDark = effectiveDarkDefault ? !invertLight : invertLight;

  // Always pick a real dark palette when the email canvas is dark (even if app theme is light),
  // and a real light palette when the email canvas is light (even if app theme is dark).
  const canvasColors = useMemo(() => {
    if (isDark) {
      const darkPreset = themeIsDark ? preset : getThemePreset(preset.counterpartId);
      const safeDark = darkPreset.isDark ? darkPreset : getThemePreset('default-dark');
      return {
        bg: safeDark.bgBase,
        text: safeDark.textPrimary,
        link: safeDark.linkColor,
        quote: safeDark.emailQuote,
      };
    }
    if (!themeIsDark) {
      return {
        bg: preset.bgBase,
        text: preset.textPrimary,
        link: preset.linkColor,
        quote: preset.emailQuote,
      };
    }
    return { bg: '#ffffff', text: '#242424', link: '#0078d4', quote: '#d1d5db' };
  }, [isDark, themeIsDark, preset]);

  const sanitizedContent = useMemo(() => {
    if (bodyHtml) {
      return sanitizeEmailHtml(bodyHtml, { allowExternalImages });
    }
    if (bodyText) {
      return `<pre style="font-family: inherit; white-space: pre-wrap; word-break: break-word;">${escapeHtml(bodyText)}</pre>`;
    }
    return '<p style="color: #888; font-style: italic;">No body content</p>';
  }, [bodyHtml, bodyText, allowExternalImages]);

  const srcDoc = useMemo(() => {
    const { bg, text, link, quote } = canvasColors;
    const font = frameFont(resolveEffectiveFont(fontFamily, customFontFamily, designStyle));
    const basePx = 14 * (fontSize === 'small' ? 0.9 : fontSize === 'large' ? 1.1 : 1);
    const fontSizePx = `${(basePx * zoom).toFixed(2)}px`;
    const darkSurfaceOverride = isDark
      ? `
            table[bgcolor="#ffffff"], table[bgcolor="#fff"], table[bgcolor="white"],
            td[bgcolor="#ffffff"], td[bgcolor="#fff"], td[bgcolor="white"],
            th[bgcolor="#ffffff"], th[bgcolor="#fff"], th[bgcolor="white"],
            div[style*="background-color:#fff"], div[style*="background-color: #fff"],
            div[style*="background-color:#ffffff"], div[style*="background-color: #ffffff"],
            table[style*="background-color:#fff"], table[style*="background-color: #fff"],
            table[style*="background-color:#ffffff"], table[style*="background-color: #ffffff"],
            td[style*="background-color:#fff"], td[style*="background-color: #fff"],
            td[style*="background-color:#ffffff"], td[style*="background-color: #ffffff"],
            body > #as-email-root > table, body > #as-email-root > div,
            body > table, body > div {
              background-color: ${bg} !important;
              color: ${text} !important;
            }`
      : '';

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <style>
            ${font.faces}
            * {
              box-sizing: border-box;
              -webkit-user-select: text !important;
              user-select: text !important;
            }
            html {
              margin: 0;
              padding: 0;
              height: auto;
              background-color: ${bg} !important;
            }
            body {
              font-family: ${font.family};
              font-size: ${fontSizePx};
              line-height: 1.6;
              color: ${text} !important;
              background-color: ${bg} !important;
              margin: 0;
              padding: 16px;
              height: auto;
              word-break: break-word;
              overflow: hidden;
              -webkit-user-select: text !important;
              user-select: text !important;
            }
            #as-email-root {
              display: flow-root;
              height: auto;
            }
            ::selection {
              background-color: ${accentTokens.softStrong} !important;
              color: inherit !important;
            }
            img { max-width: 100%; height: auto; }
            table { max-width: 100% !important; border-collapse: collapse; }
            body > table, body > div { max-width: 100% !important; }
            pre { max-width: 100%; white-space: pre-wrap; word-break: break-word; }
            a { color: ${link} !important; text-decoration: underline; }
            blockquote { border-left: 3px solid ${quote}; margin-left: 0; padding-left: 12px; }
            p { margin: 0 0 12px 0; }${darkSurfaceOverride}
          </style>
        </head>
        <body>
          <div id="as-email-root">${sanitizedContent}</div>
        </body>
      </html>
    `;
  }, [sanitizedContent, canvasColors, isDark, accentTokens.softStrong, fontFamily, customFontFamily, designStyle, fontSize, zoom]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let observer: ResizeObserver | null = null;
    let lastHeight = 0;
    let clickCleanup: (() => void) | null = null;
    const imgCleanups: Array<() => void> = [];
    const timers: number[] = [];

    const updateHeight = () => {
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc) return;
        const root = doc.getElementById('as-email-root') || doc.body;
        if (!root) return;
        // Measure only the inner content wrapper (never documentElement) to avoid ResizeObserver feedback loops.
        // A zoomed (fitted) root reports scrollHeight unzoomed; its box height is the real one.
        const box = root.getBoundingClientRect().height;
        const measured = root.style.zoom ? box : Math.max(root.scrollHeight, box);
        const bodyPadding = root === doc.body ? 0 : 32;
        const nextHeight = Math.max(Math.ceil(measured + bodyPadding), 120);
        if (Math.abs(nextHeight - lastHeight) >= 2) {
          lastHeight = nextHeight;
          iframe.style.height = `${nextHeight}px`;
        }
      } catch {
        // Fallback if sandbox restricts measurement
      }
    };

    /**
     * Newsletters are laid out at a fixed width (often 600px or more); the frame
     * does not scroll, so on a narrow screen the right side was cut off. Shrink
     * such a message to the frame's width, as phone mail apps do.
     */
    const fitWidth = () => {
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        const root = doc?.getElementById('as-email-root');
        if (!doc || !root) return;
        root.style.zoom = '';
        const available = root.clientWidth;
        const natural = root.scrollWidth;
        if (available > 0 && natural > available + 1) {
          root.style.zoom = String(Math.max(available / natural, 0.25));
        }
      } catch {
        // Ignore cross-origin restrictions
      }
    };

    const relayout = () => {
      fitWidth();
      updateHeight();
    };

    const attachObservers = () => {
      lastHeight = 0;
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc) return;

        // Auto-linkify plain-text @mentions, emails, and URLs safely before measuring.
        linkifyEmailDom(doc);

        clickCleanup?.();
        const handleDocClick = (e: MouseEvent) => {
          const el = (e.target as HTMLElement | null)?.closest('a');
          if (!el) {
            setEntityMenu(null);
            return;
          }
          const target = extractEntityFromAnchor(el as HTMLAnchorElement);
          if (!target) return;
          // Let Ctrl/Cmd+click open web URLs straight away in a new tab.
          if (target.kind === 'url' && (e.ctrlKey || e.metaKey || e.button === 1)) {
            return;
          }
          e.preventDefault();
          const rect = iframe.getBoundingClientRect();
          setEntityMenu({
            target,
            position: { x: rect.left + e.clientX, y: rect.top + e.clientY },
          });
        };
        doc.addEventListener('click', handleDocClick);
        clickCleanup = () => doc.removeEventListener('click', handleDocClick);

        relayout();

        observer?.disconnect();
        const root = doc.getElementById('as-email-root');
        if (typeof ResizeObserver !== 'undefined' && root) {
          observer = new ResizeObserver(updateHeight);
          observer.observe(root);
        }

        doc.querySelectorAll('img').forEach((img) => {
          if (img.complete) return;
          img.addEventListener('load', relayout);
          img.addEventListener('error', relayout);
          imgCleanups.push(() => {
            img.removeEventListener('load', relayout);
            img.removeEventListener('error', relayout);
          });
        });

        // Catch late table/layout/font reflows after initial load
        timers.push(window.setTimeout(relayout, 120));
        timers.push(window.setTimeout(relayout, 450));
      } catch {
        // Ignore cross-origin restrictions
      }
    };

    iframe.addEventListener('load', attachObservers);
    window.addEventListener('resize', relayout);
    // The pane can change width without the window resizing (resize handle, side panels).
    let frameWidth = iframe.clientWidth;
    const frameObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (iframe.clientWidth === frameWidth) return;
            frameWidth = iframe.clientWidth;
            relayout();
          })
        : null;
    frameObserver?.observe(iframe);
    if (iframe.contentDocument?.readyState === 'complete') {
      attachObservers();
    }

    return () => {
      iframe.removeEventListener('load', attachObservers);
      window.removeEventListener('resize', relayout);
      frameObserver?.disconnect();
      clickCleanup?.();
      observer?.disconnect();
      imgCleanups.forEach((fn) => fn());
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [srcDoc]);

  return (
    <div
      data-ui="email-canvas"
      style={{ backgroundColor: canvasColors.bg }}
      className="w-full min-w-0 px-2 py-1 relative group select-text transition-colors"
    >
      <button
        type="button"
        onClick={handleToggle}
        className="absolute top-2 right-3 z-10 px-2 py-1 text-[0.6875rem] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border-neutral-300 dark:bg-elevated dark:hover:bg-hover dark:text-neutral-300 dark:border-neutral-700 rounded border shadow-xs flex items-center gap-1 transition-opacity opacity-70 hover:opacity-100 cursor-pointer select-none"
        title={isDark ? 'View on light background' : 'View on dark background'}
      >
        {isDark ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
        <span>{isDark ? 'Light' : 'Dark'}</span>
      </button>

      {/* allow-same-origin WITHOUT allow-scripts keeps JS blocked while letting parent auto-size full height */}
      <iframe
        ref={iframeRef}
        title="Email content"
        srcDoc={srcDoc}
        scrolling="no"
        style={{ backgroundColor: canvasColors.bg }}
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        className="block w-full border-0 min-h-[120px] transition-colors"
      />

      {entityMenu && (
        <EmailEntityMenu
          target={entityMenu.target}
          position={entityMenu.position}
          onClose={() => setEntityMenu(null)}
        />
      )}
    </div>
  );
}
