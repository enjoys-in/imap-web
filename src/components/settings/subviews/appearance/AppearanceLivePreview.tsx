'use client';

import React from 'react';
import { Eye, Star, Paperclip, Send } from '@/components/ui/icons';
import { useGeneralSettingsStore, HeaderTheme } from '@/stores/useGeneralSettingsStore';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { CORNER_PRESETS, getDesignStylePreset, normalizeFontChoice, resolveEffectiveFont } from '@/lib/themes';
import { cn } from '@/lib/utils';

const HEADER_THEME_GRADIENTS: Record<HeaderTheme, string> = {
  classic: 'from-[#004578] via-[#005a9e] to-[#003056]',
  sunset: 'from-[#782800] via-[#9e3f00] to-[#560020]',
  ocean: 'from-[#004d61] via-[#006680] to-[#002f3d]',
  circuit: 'from-[#1f242b] via-[#2a303c] to-[#14171c]',
  aurora: 'from-[#004d40] via-[#00695c] to-[#00332c]',
};

export function AppearanceLivePreview() {
  const density = useGeneralSettingsStore((s) => s.density || 'comfortable');
  const previewLines = useGeneralSettingsStore((s) => s.previewLines ?? 1);
  const showAvatars = useGeneralSettingsStore((s) => s.showAvatars ?? true);
  const headerTheme = useGeneralSettingsStore((s) => s.headerTheme || 'classic');
  const fontSize = useGeneralSettingsStore((s) => s.fontSize || 'medium');
  const fontFamily = useGeneralSettingsStore((s) => normalizeFontChoice(s.fontFamily));
  const customFontFamily = useGeneralSettingsStore((s) => s.customFontFamily || '');
  const cornerStyle = useGeneralSettingsStore((s) => s.cornerStyle || 'auto');
  const senderProminence = useGeneralSettingsStore((s) => s.senderProminence || 'senderFirst');
  const dateDisplayFormat = useGeneralSettingsStore((s) => s.dateDisplayFormat || 'relative');
  const unreadIndicatorStyle = useGeneralSettingsStore((s) => s.unreadIndicatorStyle || 'dot');

  const { preset, designStyle, surfaceEffect, accentColor, accentTokens } = useResolvedTheme();
  const stylePreset = getDesignStylePreset(designStyle);

  const isCompact = density === 'compact';
  const isMinimalHeader = designStyle === 'apple' || designStyle === 'google' || designStyle === 'proton';
  const headerGradient =
    headerTheme === 'classic' ? 'bg-[image:var(--header-bg)] text-header-fg' : `bg-gradient-to-r text-white ${HEADER_THEME_GRADIENTS[headerTheme]}`;

  const previewFont = resolveEffectiveFont(fontFamily, customFontFamily, designStyle);
  const cardRadius =
    cornerStyle === 'auto' ? stylePreset.preview.cardRadius : CORNER_PRESETS[cornerStyle]['--r-row'];
  const textScaleClass =
    fontSize === 'small' ? 'text-[0.6875rem]' : fontSize === 'large' ? 'text-sm' : 'text-xs';

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-neutral-500" />
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs">
            Live Interactive Preview
          </h3>
        </div>
        <div className="flex items-center gap-1.5 text-[0.625rem]">
          <span className="px-2 py-0.5 rounded-full bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-medium">
            Style: {stylePreset.label}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-medium">
            Theme: {preset.label}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-medium capitalize">
            {surfaceEffect}
          </span>
        </div>
      </div>

      <div
        className="p-3 space-y-2 border transition-all"
        style={{
          backgroundColor: preset.bgSurface,
          borderColor: preset.border,
          borderRadius: stylePreset.preview.cardRadius,
        }}
      >
        {/* Header Preview Strip */}
        <div
          className={cn(
            'h-7 flex items-center justify-between px-2.5 gap-2 shadow-xs transition-all duration-300',
            !isMinimalHeader && headerGradient
          )}
          style={{
            borderRadius: stylePreset.preview.buttonRadius,
            backgroundColor: isMinimalHeader ? preset.bgElevated : undefined,
            color: isMinimalHeader ? preset.textPrimary : '#ffffff',
            border: isMinimalHeader ? `1px solid ${preset.border}` : undefined,
          }}
        >
          <div className="flex items-center gap-1.5">
            <Send className="w-2.5 h-2.5 -rotate-12" />
            <span className="text-[0.625rem] font-semibold tracking-tight">
              AirSend · {stylePreset.label}
            </span>
          </div>
          <span
            className="text-[0.5625rem] font-semibold px-2 py-0.5"
            style={{
              backgroundColor: accentColor,
              color: accentTokens.contrast,
              borderRadius: designStyle === 'google' || designStyle === 'apple' ? '9999px' : stylePreset.preview.buttonRadius,
            }}
          >
            New mail
          </span>
        </div>

        {/* Message Item Preview */}
        <div
          className={cn('border shadow-xs transition-all relative overflow-hidden', isCompact ? 'p-2' : 'p-3')}
          style={{
            fontFamily: previewFont,
            backgroundColor: preset.bgBase,
            borderColor: designStyle === 'proton' ? accentColor : preset.border,
            borderRadius: cardRadius,
            borderLeftWidth: unreadIndicatorStyle === 'border' || designStyle === 'outlook' ? '3px' : '1px',
            borderLeftColor: unreadIndicatorStyle === 'border' || designStyle === 'outlook' ? accentColor : preset.border,
          }}
        >
          <div className="flex items-start gap-2.5">
            {unreadIndicatorStyle === 'dot' && (
              <span
                className="w-2 h-2 rounded-full shrink-0 mt-1.5"
                style={{ backgroundColor: accentColor }}
              />
            )}

            {showAvatars && (
              <div
                className={cn(
                  'rounded-full flex items-center justify-center font-bold shrink-0 shadow-xs',
                  isCompact ? 'w-6 h-6 text-[0.625rem]' : 'w-8 h-8 text-xs'
                )}
                style={{ backgroundColor: accentColor, color: accentTokens.contrast }}
              >
                AS
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    textScaleClass,
                    senderProminence === 'senderFirst' ? 'font-bold' : 'font-normal opacity-80',
                    'truncate'
                  )}
                  style={{ color: preset.textPrimary }}
                >
                  AirSend Product Team
                </span>
                <span className="text-[0.625rem] shrink-0" style={{ color: preset.textMuted }}>
                  {dateDisplayFormat === 'relative' ? '5m ago' : '10:42 AM'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={cn(
                    textScaleClass,
                    senderProminence === 'subjectFirst' || unreadIndicatorStyle === 'bold'
                      ? 'font-bold'
                      : 'font-medium',
                    'truncate'
                  )}
                  style={{ color: preset.textSecondary }}
                >
                  Welcome to your customized AirSend workspace
                </span>
                <Paperclip className="w-3 h-3 shrink-0" style={{ color: preset.textMuted }} />
                <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
              </div>

              {previewLines > 0 && (
                <p
                  className={cn(
                    'text-[0.6875rem] mt-0.5 leading-snug',
                    previewLines === 1 && 'line-clamp-1',
                    previewLines === 2 && 'line-clamp-2',
                    previewLines === 3 && 'line-clamp-3'
                  )}
                  style={{ color: preset.textMuted }}
                >
                  Preview of how messages render across your workspace with the selected Look/Style, theme palette, surface finish, accent color, density, and typography.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
