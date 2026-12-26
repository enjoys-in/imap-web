import type { MailMessageMetadata } from '@/types';
import type { MailActionEventDetail, MailActionType } from '@/lib/events/mailActionEvents';

export type RunMailAction = (action: MailActionType, detail?: Partial<MailActionEventDetail>) => void;

export interface MailContextTarget {
  email: MailMessageMetadata;
  members: MailMessageMetadata[];
}
