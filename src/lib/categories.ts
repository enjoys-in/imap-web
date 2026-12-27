import type { CategoryItem } from '@/stores/useMailMetaStore';
import type { MailMessageMetadata } from '@/types';

/**
 * IMAP keyword that marks a message with a category. Built from the category id,
 * not its name, so renaming keeps existing messages tagged, and limited to
 * atom characters (RFC 3501: no spaces, parentheses, braces, quotes, %, *, ] or \).
 */
export function categoryKeyword(category: Pick<CategoryItem, 'id'>): string {
  return `$${category.id.replace(/[^A-Za-z0-9_.-]/g, '_')}`;
}

/** The category a stored keyword stands for, if it is still defined. */
export function categoryForKeyword(keyword: string, categories: readonly CategoryItem[]): CategoryItem | undefined {
  return categories.find((c) => categoryKeyword(c) === keyword);
}

export const CATEGORY_SWATCHES = ['#0078d4', '#107c41', '#d83b01', '#5c2d91', '#a4262c', '#ffb900', '#038387', '#8764b8'];

/**
 * Normalises what callers pass to categorize — a keyword, a category id or a
 * category name — into the IMAP-safe keyword. Unknown names are sanitised too.
 */
export function resolveCategoryKeyword(value: string, categories: readonly CategoryItem[]): string {
  if (value.startsWith('$')) return value;
  const match = categories.find((c) => c.id === value || c.name.toLowerCase() === value.toLowerCase());
  return categoryKeyword(match ?? { id: value });
}

/** The category keywords on a message: applied here, or listed by the server among its flags. */
export function categoryKeywordsOf(
  message: Pick<MailMessageMetadata, 'categoryKeywords' | 'flags'>,
  categories: readonly CategoryItem[]
): string[] {
  const known = new Set(categories.map(categoryKeyword));
  const listed = Array.isArray(message.flags) ? message.flags.map(String).filter((flag) => known.has(flag)) : [];
  return [...new Set([...(message.categoryKeywords ?? []), ...listed])];
}
