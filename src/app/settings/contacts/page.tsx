import React from 'react';
import { ContactsSettingsView } from '@/components/settings/subviews/ContactsSettingsView';

export const metadata = {
  title: 'Contacts — AirSend Settings',
  description: 'Contacts sync with your CardDAV address book.',
};

export default function ContactsSettingsPage() {
  return <ContactsSettingsView />;
}
