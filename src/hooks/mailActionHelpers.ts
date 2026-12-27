import { useMailStore, useToastStore, type ToastItem } from '@/stores';
import { useMailMetaStore } from '@/stores/useMailMetaStore';
import { categoryForKeyword, categoryKeywordsOf, resolveCategoryKeyword } from '@/lib/categories';
import type { MailMessageMetadata } from '@/types';

/** Result toast for the categorize action; `before` is the message as it was before the toggle. */
export function categoryToast(keyword: string | null, before: Pick<MailMessageMetadata, 'categoryKeywords' | 'flags'> | null): Omit<ToastItem, 'id'> {
  if (!keyword) return { title: 'Categories cleared', description: 'Removed all category labels', type: 'info' };
  const categories = useMailMetaStore.getState().categories;
  const resolved = resolveCategoryKeyword(keyword, categories);
  const name = categoryForKeyword(resolved, categories)?.name ?? keyword;
  const removed = before ? categoryKeywordsOf(before, categories).includes(resolved) : false;
  return removed
    ? { title: 'Category removed', description: `Removed ${name}`, type: 'info' }
    : { title: 'Categorized', description: `Tagged with ${name}`, type: 'info' };
}
