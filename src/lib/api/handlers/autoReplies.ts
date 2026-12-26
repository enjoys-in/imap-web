import { apiClient } from '../client';

/** imap-api /automatic-replies (VacationSenderService, RFC 3834 responder). */
export interface AutoReplySettings {
  isEnabled: boolean;
  onlyDuringPeriod: boolean;
  /** ISO instant. */
  startTime?: string | null;
  endTime?: string | null;
  timeZone?: string;
  onlyContacts: boolean;
  replyOutsideOrg: boolean;
  messageText: string;
  messageHtml?: string | null;
  /** Reply to the same sender at most once per this many days. */
  rateLimitDays?: number;
}

/** Fields sent on save. Start/end may be local wall times ("YYYY-MM-DDTHH:mm") read in `timeZone`. */
export type AutoReplyUpdate = Partial<AutoReplySettings>;

export const DEFAULT_AUTO_REPLIES: AutoReplySettings = {
  isEnabled: false,
  onlyDuringPeriod: false,
  startTime: null,
  endTime: null,
  timeZone: 'UTC',
  onlyContacts: false,
  replyOutsideOrg: true,
  messageText: '',
  rateLimitDays: 1,
};

type RawAutoReply = Record<string, unknown> | null | undefined;

function fromServer(raw: RawAutoReply): AutoReplySettings {
  if (!raw) return DEFAULT_AUTO_REPLIES;
  const pick = (snake: string, camel: string) => raw[snake] ?? raw[camel];
  return {
    isEnabled: Boolean(pick('is_enabled', 'isEnabled')),
    onlyDuringPeriod: Boolean(pick('only_during_period', 'onlyDuringPeriod')),
    startTime: (pick('start_time', 'startTime') as string | null) ?? null,
    endTime: (pick('end_time', 'endTime') as string | null) ?? null,
    timeZone: (pick('time_zone', 'timeZone') as string) || 'UTC',
    onlyContacts: Boolean(pick('only_contacts', 'onlyContacts')),
    replyOutsideOrg: pick('reply_outside_org', 'replyOutsideOrg') !== false,
    messageText: (pick('message_text', 'messageText') as string) ?? '',
    messageHtml: (pick('message_html', 'messageHtml') as string | null) ?? null,
    rateLimitDays: Number(pick('rate_limit_days', 'rateLimitDays')) || 1,
  };
}

/** Loads the signed-in account's settings; the server answers defaults when none are saved. */
export async function getAutoReplies(accountEmail?: string): Promise<AutoReplySettings> {
  const query = accountEmail ? `?accountEmail=${encodeURIComponent(accountEmail)}` : '';
  const data = await apiClient.get<{ result?: RawAutoReply }>(`/automatic-replies${query}`);
  return fromServer(data?.result ?? (data as RawAutoReply));
}

/** Saves and returns what the server stored. Throws when the server rejects it. */
export async function updateAutoReplies(accountEmail: string, settings: AutoReplyUpdate): Promise<AutoReplySettings> {
  const data = await apiClient.put<{ result?: RawAutoReply }>('/automatic-replies', { accountEmail, ...settings });
  return fromServer(data?.result ?? (data as RawAutoReply));
}
