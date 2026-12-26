import type { SettingsChoice } from '@/components/settings/ui';
import type { PushAudience } from '@/lib/notifications/mailAudience';
import type { GeneralSettingsState, NotificationAudience } from '@/stores/useGeneralSettingsStore';

export const NOTIFICATION_KEYS = [
  'inAppNotificationsEnabled',
  'inAppNotificationAudience',
  'inAppMentionsOnly',
  'inAppSoundEnabled',
  'pushNotificationsEnabled',
  'pushNotificationAudience',
  'pushIncludePreview',
  'badgeCountEnabled',
  'calendarRemindersEnabled',
  'vipSenders',
  'quietHoursEnabled',
  'quietHoursStart',
  'quietHoursEnd',
  'quietHoursDays',
  'quietHoursAllowVip',
] as const;

export type NotificationKey = (typeof NOTIFICATION_KEYS)[number];
export type NotificationDraft = Pick<GeneralSettingsState, NotificationKey>;

export interface NotificationCardProps {
  draft: NotificationDraft;
  setField: <F extends NotificationKey>(key: F, value: NotificationDraft[F]) => void;
}

export const IN_APP_AUDIENCE_OPTIONS: readonly SettingsChoice<NotificationAudience>[] = [
  { value: 'all', label: 'All new messages', description: 'A banner for every new message in your Inbox.' },
  { value: 'direct', label: 'Sent directly to me', description: 'Only when your address is on the To line.' },
  { value: 'vip', label: 'VIP senders only', description: 'Only from the addresses in your VIP list below.' },
  {
    value: 'high_priority',
    label: 'High importance only',
    description: 'Only messages marked high priority (X-Priority 1–2 or Importance: high).',
  },
];

/** The push server can filter on these two only. */
export const PUSH_AUDIENCE_OPTIONS: readonly SettingsChoice<PushAudience>[] = [
  { value: 'all', label: 'All new messages', description: 'A notification for every new Inbox message.' },
  { value: 'direct', label: 'Sent directly to me', description: 'Only when your address is on the To line.' },
];

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
