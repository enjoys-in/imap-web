import React from 'react';
import { AccountGeneralSettingsView } from '@/components/settings/subviews/account-general/AccountGeneralSettingsView';

export const metadata = {
  title: 'General & Server Settings — AirSend',
  description: 'Your name and the IMAP and SMTP servers and credentials for this mailbox.',
};

export default function AccountGeneralSettingsPage() {
  return <AccountGeneralSettingsView />;
}
