import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import type { AccountAppearanceSettings } from '@/types/perAccountSettings';
import type { MailSortDirection, MailSortField } from '@/stores/useMailStore';

const FIELD: Record<AccountAppearanceSettings['defaultSortBy'], MailSortField> = {
  date: 'date',
  sender: 'from',
  subject: 'subject',
  size: 'size',
};

/** The account's default message-list sort, applied whenever a folder is opened. */
export function accountDefaultSort(accountId: string): { sortField: MailSortField; sortDirection: MailSortDirection } {
  const { defaultSortBy, defaultSortOrder } = useAccountSettingsStore.getState().getSettings(accountId).appearance;
  return { sortField: FIELD[defaultSortBy], sortDirection: defaultSortOrder === 'ascending' ? 'asc' : 'desc' };
}
