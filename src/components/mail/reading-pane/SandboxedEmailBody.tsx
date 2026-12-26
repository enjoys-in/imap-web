'use client';

import React, { useMemo, useEffect, useRef, useState } from 'react';
import { sanitizeEmailHtml } from '@/lib/sanitizeHtml';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { normalizeFontChoice, resolveEffectiveFont } from '@/lib/themes';
import { Sun, Moon } from '@/components/ui/icons';

interface SandboxedEmailBodyProps {
  bodyHtml?: string;
  bodyText?: string;
  allowExternalImages?: boolean;
  canvasLight?: boolean;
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
  zoom = 1,
}: SandboxedEmailBodyProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { isDark: themeIsDark, preset, accentTokens } = useResolvedTheme();
  const smartDarkInvert = useGeneralSettingsStore((s) => s.smartDarkInvert ?? true);
  const fontFamily = useGeneralSettingsStore((s) => normalizeFontChoice(s.fontFamily));
  const customFontFamily = useGeneralSettingsStore((s) => s.customFontFamily || '');
  const designStyle = useGeneralSettingsStore((s) => s.designStyle || 'default');
  const fontSize = useGeneralSettingsStore((s) => s.fontSize || 'medium');
  // The local toggle follows the parent's canvas setting until the user flips it here.
  const [localInvert, setLocalInvert] = useState<{ source: boolean; value: boolean }>({ source: canvasLight, value: canvasLight });
  const invertLight = localInvert.source === canvasLight ? localInvert.value : canvasLight;
  const setInvertLight = (update: (v: boolean) => boolean) =>
    setLocalInvert({ source: canvasLight, value: update(invertLight) });

  const effectiveDarkDefault = themeIsDark && smartDarkInvert;
  const isDark = effectiveDarkDefault ? !invertLight : invertLight;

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
    const bg = isDark ? preset.bgBase : (themeIsDark ? '#ffffff' : preset.bgBase);
    const text = isDark ? preset.textPrimary : (themeIsDark ? '#242424' : preset.textPrimary);
    const link = isDark ? preset.linkColor : (themeIsDark ? '#0078d4' : preset.linkColor);
    const quote = isDark ? preset.emailQuote : (themeIsDark ? '#d1d5db' : preset.emailQuote);
    // The app font, without CSS variables (the iframe doesn't inherit them).
    const fontCss = resolveEffectiveFont(fontFamily, customFontFamily, designStyle).replace(/var\(--font-geist-[a-z]+\),?\s*/g, '');
    const basePx = fontSize === 'small' ? 12.5 : fontSize === 'large' ? 15.5 : 13.5;
    const fontSizePx = `${(basePx * zoom).toFixed(2)}px`;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <style>
            * {
              box-sizing: border-box;
              -webkit-user-select: text !important;
              user-select: text !important;
            }
            html, body {
              font-family: ${fontCss};
              font-size: ${fontSizePx};
              line-height: 1.6;
              color: ${text} !important;
              background-color: ${bg} !important;
              margin: 0;
              padding: 16px;
              word-break: break-word;
              overflow-x: auto;
              -webkit-user-select: text !important;
              user-select: text !important;
            }
            ::selection {
              background-color: ${accentTokens.softStrong} !important;
              color: inherit !important;
            }
            img { max-width: 100%; height: auto; }
            table { max-width: 100% !important; border-collapse: collapse; }
            pre { max-width: 100%; white-space: pre-wrap; word-break: break-word; }
            a { color: ${link} !important; text-decoration: underline; }
            blockquote { border-left: 3px solid ${quote}; margin-left: 0; padding-left: 12px; }
            p { margin: 0 0 12px 0; }
          </style>
        </head>
        <body>
          ${sanitizedContent}
        </body>
      </html>
    `;
  }, [sanitizedContent, isDark, themeIsDark, preset, accentTokens.softStrong, fontFamily, customFontFamily, designStyle, fontSize, zoom]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (doc) {
          const height = doc.documentElement.scrollHeight || doc.body.scrollHeight;
          iframe.style.height = `${Math.max(height + 24, 180)}px`;
        }
      } catch {
        // Fallback
      }
    };

    iframe.addEventListener('load', handleLoad);
    return () => iframe.removeEventListener('load', handleLoad);
  }, [srcDoc]);

  return (
    <div className="flex-1 overflow-y-auto bg-white dark:bg-[#1f1f1f] p-2 relative group select-text transition-colors">
      <button
        onClick={() => setInvertLight((v) => !v)}
        className="absolute top-3 right-4 z-10 px-2 py-1 text-[11px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border-neutral-300 dark:bg-[#292929] dark:hover:bg-[#383838] dark:text-neutral-300 dark:border-neutral-700 rounded border shadow-xs flex items-center gap-1 transition-opacity opacity-70 hover:opacity-100 cursor-pointer select-none"
        title={isDark ? 'View on light background' : 'View on dark background'}
      >
        {isDark ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
        <span>{isDark ? 'Light' : 'Dark'}</span>
      </button>

      <iframe
        ref={iframeRef}
        title="Email content"
        srcDoc={srcDoc}
        sandbox="allow-popups allow-popups-to-escape-sandbox"
        className="w-full border-0 min-h-[260px] bg-white dark:bg-[#1f1f1f] transition-colors"
      />
    </div>
  );
}
