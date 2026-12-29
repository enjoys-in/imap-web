import type { MailDeliverySettings } from '@/lib/api/handlers/calendarAdmin';
import type { Account } from '@/types';

export type SendingChoice = 'airsend' | 'account' | 'custom';

const ROUTE_NAMES: Record<Exclude<MailDeliverySettings['route'], ''>, string> = {
  smtp: 'your own SMTP server',
  relay: "AirSend's mail server",
  system: "the calendar server's SMTP account",
};

export const isAirSendAvailable = (delivery: MailDeliverySettings | undefined): boolean =>
  Boolean(delivery?.options.find((option) => option.mode === 'relay')?.available);

export const canShareAccountSmtp = (account: Account | null | undefined): account is Account =>
  Boolean(account?.smtpHost) && account?.smtpConfigured !== false;

export function deliveryDescription(delivery: MailDeliverySettings): string {
  if (delivery.route) return `Invitations are sent through ${ROUTE_NAMES[delivery.route]}.`;
  return delivery.reason ? `Invitations can't be emailed: ${delivery.reason}` : "Invitations can't be emailed yet.";
}

export function isAccountSmtp(
  saved: { host?: string; username?: string } | null | undefined,
  account: Account | null | undefined
): boolean {
  if (!saved?.host || !account?.smtpHost) return false;
  const username = (account.smtpUserName || account.userName || account.email).toLowerCase();
  return saved.host.toLowerCase() === account.smtpHost.toLowerCase() && (saved.username ?? '').toLowerCase() === username;
}

export function initialChoice(
  delivery: MailDeliverySettings | undefined,
  saved: { configured: boolean; host?: string; username?: string } | null,
  account: Account | null | undefined
): SendingChoice {
  if (delivery?.mode === 'relay' && isAirSendAvailable(delivery)) return 'airsend';
  if (saved?.configured) return isAccountSmtp(saved, account) ? 'account' : 'custom';
  if (isAirSendAvailable(delivery)) return 'airsend';
  return canShareAccountSmtp(account) ? 'account' : 'custom';
}
