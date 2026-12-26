'use client';

import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { getTranslationCatalog } from '@/lib/i18n/translations';

export function useTranslation() {
  const language = useGeneralSettingsStore((s) => s.language);
  return getTranslationCatalog(language);
}
