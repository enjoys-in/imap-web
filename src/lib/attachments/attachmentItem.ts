import type { MailAttachment } from '@/types';
import { detectAttachmentType, type AttachmentTypeInfo } from './attachmentKind';
import type { AttachmentRef } from './attachmentRequest';

/** An attachment of a stored message, with where to fetch it and how to show it. */
export interface AttachmentItem {
  attachment: MailAttachment;
  /** null when the message has no server uid yet (nothing can be fetched). */
  ref: AttachmentRef | null;
  info: AttachmentTypeInfo;
}

export function toAttachmentItems(
  attachments: readonly MailAttachment[],
  folder: string,
  uid: string | number | undefined
): AttachmentItem[] {
  return attachments.map((attachment) => ({
    attachment,
    ref: uid ? { folder, uid, part: attachment.part || attachment.id } : null,
    info: detectAttachmentType(attachment.contentType, attachment.fileName),
  }));
}
