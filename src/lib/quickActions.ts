import { emailsApi } from '@/lib/api';
import { createAppointment } from '@/lib/api/handlers/calendar';
import { parseIcsInvite, type ParsedIcsInvite } from '@/lib/icsParser';
import { detectOtpCode, mentionsAuthCode, type DetectedOtp } from '@/lib/otpParser';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useToastStore } from '@/stores/useToastStore';
import type { CalendarEvent } from '@/components/calendar/types';
import type { MailAttachment, MailMessageMetadata } from '@/types';

const CODE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type CodeSource = Pick<MailMessageMetadata, 'id' | 'folderId' | 'subject' | 'date'>;

type WithAttachments = MailMessageMetadata & { attachments?: MailAttachment[] };

export const mayHaveCode = (email: CodeSource): boolean =>
  Date.now() - new Date(email.date).getTime() < CODE_MAX_AGE_MS && mentionsAuthCode(email.subject);

export async function findCode(email: CodeSource): Promise<DetectedOtp | null> {
  const fromSubject = detectOtpCode(email.subject);
  if (fromSubject) return fromSubject;
  const body = await emailsApi.getEmailBody(email.id, email.folderId);
  return detectOtpCode(email.subject, body.bodyText, body.bodyHtml);
}

export async function copyCode(otp: DetectedOtp): Promise<boolean> {
  const copied = await navigator.clipboard.writeText(otp.code).then(() => true, () => false);
  useToastStore.getState().addToast(
    copied
      ? { title: 'Code copied', description: `${otp.formattedCode} is on your clipboard.`, type: 'success', duration: 3000 }
      : { title: 'Could not copy', description: `The browser blocked the clipboard. The code is ${otp.formattedCode}.`, type: 'error' }
  );
  return copied;
}

export async function copyCodeFrom(email: CodeSource): Promise<void> {
  const otp = await findCode(email).catch(() => null);
  if (otp) await copyCode(otp);
  else useToastStore.getState().addToast({ title: 'No code found', description: email.subject, type: 'info' });
}

export function inviteAttachment(email: MailMessageMetadata): MailAttachment | undefined {
  return (email as WithAttachments).attachments?.find(
    (attachment) =>
      attachment.fileName?.toLowerCase().endsWith('.ics') || /calendar|ics/i.test(attachment.contentType ?? '')
  );
}

async function loadInvite(email: MailMessageMetadata): Promise<ParsedIcsInvite | null> {
  const attachment = inviteAttachment(email) as (MailAttachment & { part?: string }) | undefined;
  if (!attachment) return null;
  const blob = await emailsApi.downloadAttachment(email.folderId, email.uid || email.id, attachment.part || attachment.id);
  return parseIcsInvite(await blob.text());
}

const reportCalendarError = (error: unknown): void => {
  useToastStore.getState().addToast({
    title: 'Not added to calendar',
    description: error instanceof Error ? error.message : 'The calendar server did not accept the event.',
    type: 'error',
  });
};

function announceAdded(title: string, start: Date): void {
  useToastStore.getState().addToast({
    title: 'Added to calendar',
    description: `${title} · ${start.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}`,
    type: 'success',
  });
  void useCalendarsStore.getState().load({ force: true }).catch(() => undefined);
}

export async function addInviteToCalendar(email: MailMessageMetadata): Promise<boolean> {
  try {
    const invite = await loadInvite(email);
    if (!invite) throw new Error('This message has no readable calendar invitation.');
    await createAppointment({
      title: invite.summary,
      startUtc: invite.start.toISOString(),
      endUtc: invite.end.toISOString(),
      location: invite.location || invite.meetingUrl || '',
      notes: invite.description || '',
      isAllDay: invite.isAllDay,
      recurrenceRule: invite.recurrenceRule,
    });
    announceAdded(invite.summary, invite.start);
    return true;
  } catch (error) {
    reportCalendarError(error);
    return false;
  }
}

export async function saveQuickEvent(event: Partial<CalendarEvent>, email?: MailMessageMetadata | null): Promise<boolean> {
  try {
    const start = event.startUtc ? new Date(event.startUtc) : new Date();
    const end = event.endUtc ? new Date(event.endUtc) : new Date(start.getTime() + (event.durationHours || 1) * 3_600_000);
    const title = event.title || email?.subject || 'New event';
    await createAppointment({
      title,
      startUtc: start.toISOString(),
      endUtc: end.toISOString(),
      isAllDay: event.isAllDay,
      location: event.location || '',
      notes: event.description || (email ? `From email: "${email.subject}"\n${email.fromName} <${email.fromAddress}>` : ''),
      attendees: event.participants?.map((participant) => participant.name).filter((name) => name.includes('@')),
    });
    announceAdded(title, start);
    return true;
  } catch (error) {
    reportCalendarError(error);
    return false;
  }
}
