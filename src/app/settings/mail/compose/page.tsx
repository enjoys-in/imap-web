import React from 'react';
import { ComposeSettingsView } from '@/components/settings/subviews/compose/ComposeSettingsView';

export const metadata = {
  title: 'Compose and reply — AirSend Settings',
  description: 'Signature, conversations, undo send and sign-out cleanup.',
};

export default function MailComposePage() {
  return <ComposeSettingsView />;
}
