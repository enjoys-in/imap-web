'use client';

import React from 'react';
import { useSnoozeWaker } from '@/hooks/useSnoozeWaker';
import { useFollowUpWatcher } from '@/hooks/useFollowUpWatcher';
import { MailToolsModal } from './MailToolsModal';
import { MessageInspectorModal } from '../inspector';
import { BulkExportProgress } from '../command-bar/BulkExportProgress';

/** App-wide: wakes snoozed mail, watches follow-ups, and hosts the mail tools, inspector and export progress. */
export function MailToolsHost() {
  useSnoozeWaker();
  useFollowUpWatcher();
  return (
    <>
      <MailToolsModal />
      <MessageInspectorModal />
      <BulkExportProgress />
    </>
  );
}
