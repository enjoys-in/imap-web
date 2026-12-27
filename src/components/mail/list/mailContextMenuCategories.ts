import React from 'react';
import { Check } from '@/components/ui/icons';
import { ContextMenuItem } from '@/components/ui/ContextMenu';
import { MailMessage, MailMessageMetadata } from '@/types';
import { useMailMetaStore } from '@/stores/useMailMetaStore';
import { categoryKeyword, categoryKeywordsOf } from '@/lib/categories';
import type { RunMailAction } from './mailContextMenuTypes';

type SwatchIcon = React.ComponentType<{ className?: string }>;
const swatchCache = new Map<string, SwatchIcon>();

/** A colour dot icon for a category (with a check when applied); cached per colour/state. */
function swatch(color: string, applied: boolean): SwatchIcon {
  const key = `${color}|${applied}`;
  const cached = swatchCache.get(key);
  if (cached) return cached;
  const Icon: SwatchIcon = ({ className }) =>
    React.createElement(
      'span',
      {
        className: `${className ?? ''} inline-flex items-center justify-center rounded-full`,
        style: { backgroundColor: color, width: 14, height: 14 },
      },
      applied ? React.createElement(Check, { className: 'w-2.5 h-2.5 text-white', strokeWidth: 3 }) : null
    );
  Icon.displayName = `CategorySwatch(${color})`;
  swatchCache.set(key, Icon);
  return Icon;
}

/** "Categorize" submenu built from the user's categories (Settings → Categories). */
export function buildCategoryItems(email: MailMessageMetadata | MailMessage, run: RunMailAction): ContextMenuItem[] {
  const categories = useMailMetaStore.getState().categories;
  const applied = new Set(categoryKeywordsOf(email, categories));
  return [
    ...categories.map((category) => {
      const keyword = categoryKeyword(category);
      return {
        label: category.name,
        icon: swatch(category.color, applied.has(keyword)),
        onClick: () => run('categorize', { category: keyword }),
      };
    }),
    { divider: true, label: '' },
    { label: 'Clear all categories', disabled: applied.size === 0, onClick: () => run('categorize', { category: null }) },
    { label: 'Manage categories…', onClick: () => window.location.assign('/settings/accounts/categories') },
  ];
}
