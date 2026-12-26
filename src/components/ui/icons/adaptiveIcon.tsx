'use client';

import React from 'react';
import type { LucideIcon, LucideProps } from 'lucide-react';
import type { FluentIcon } from '@fluentui/react-icons';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import type { DesignStyle } from '@/lib/themes';

/** Looks that follow Microsoft's Fluent design use Fluent UI glyphs. */
const FLUENT_STYLES: ReadonlySet<DesignStyle> = new Set<DesignStyle>(['default', 'windows', 'outlook']);

/** True when the current Look/Style uses Fluent icons. */
export function useFluentIcons(): boolean {
  return useGeneralSettingsStore((s) => FLUENT_STYLES.has(s.designStyle || 'default'));
}

/**
 * One icon that switches set with the Look/Style. It keeps lucide's props, so
 * existing usages (`className="w-4 h-4"`, colour classes) work unchanged; Fluent
 * glyphs are filled with currentColor and sized by the same classes.
 */
export function adaptiveIcon(name: string, Lucide: LucideIcon, Fluent: FluentIcon): LucideIcon {
  const Icon = React.forwardRef<SVGSVGElement, LucideProps>(function AdaptiveIcon(props, ref) {
    const fluent = useFluentIcons();
    if (!fluent) return <Lucide ref={ref} {...props} />;

    // Stroke props only mean something to lucide's outline icons.
    const { size, color, style, ...rest } = props;
    delete rest.strokeWidth;
    delete rest.absoluteStrokeWidth;
    const sized = size !== undefined ? { width: size, height: size } : undefined;
    return (
      <Fluent
        aria-hidden={rest['aria-label'] ? undefined : true}
        {...(rest as React.SVGAttributes<SVGElement>)}
        style={{ ...sized, ...(color ? { color } : undefined), ...style }}
      />
    );
  });
  Icon.displayName = name;
  return Icon as unknown as LucideIcon;
}
