import type { MailMessageMetadata } from '@/types';

/** The registered IMAP keyword for important mail (RFC 8457); Gmail's own flag counts as well. */
export const IMPORTANT_KEYWORD = '$Important';

export const isImportant = (message: Pick<MailMessageMetadata, 'flags'>): boolean =>
  Boolean(message.flags?.some((flag) => /^[$\\]important$/i.test(flag)));
