import { apiClient } from '../client';

export interface SharedAccountSmtp {
  host: string;
  port: number;
  fromEmail: string;
}

interface SharedAccountSmtpResponse {
  success?: boolean;
  message?: string;
  result?: SharedAccountSmtp | null;
}

export async function shareAccountSmtpWithCalendar(calendarId: string): Promise<SharedAccountSmtp> {
  const response = await apiClient.post<SharedAccountSmtpResponse>('/calendar/use-account-smtp', { calendarId });
  if (response?.success !== true || !response.result) {
    throw new Error(response?.message || 'The SMTP server could not be shared with the calendar.');
  }
  return response.result;
}
