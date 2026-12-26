'use client';

import React from 'react';
import { SettingsToggle } from '@/components/settings/ui';
import { useClientValue } from '@/hooks/useClientValue';
import { systemReducesMotion } from '@/lib/themes/applyTheme';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export function MotionSelector() {
  const reduceMotion = useGeneralSettingsStore((s) => s.reduceMotion);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const systemOff = useClientValue(systemReducesMotion, false);

  return (
    <SettingsToggle
      label="Animations and smooth transitions"
      description={
        systemOff
          ? 'Animation effects are turned off in your operating system, so AirSend keeps still too.'
          : 'Pages, menus, messages and theme changes ease in and out. Turn off for an instant interface.'
      }
      checked={!reduceMotion && !systemOff}
      disabled={systemOff}
      onChange={(enabled) => updateSettings({ reduceMotion: !enabled })}
    />
  );
}
