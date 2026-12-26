import { useMailStore, useToastStore } from '@/stores';
import { requireSpecialFolder } from './mailActionFolders';
import { moveWithUndo, resolveTargets } from './mailActionBulk';
import { createTaskFromEmail, exportMessageAsEml, saveSenderToContacts, toggleConversationMute } from './mailActionMessageTools';
import { openMessageInspector } from '@/stores/useMessageInspectorStore';
import { allowSender, blockDomain, blockSender } from '@/lib/mailFilters/senderLists';
import { MailActionEventDetail } from '@/lib/events/mailActionEvents';
import { MailMessage } from '@/types';

export function handleAdvancedMailAction(
  detail: MailActionEventDetail,
  activeEmail: MailMessage | null,
  hasTarget: boolean
): boolean {
  const mailStore = useMailStore.getState();
  const toastStore = useToastStore.getState();
  const { runSearch } = mailStore;

  switch (detail.action) {
    case 'report-junk':
    case 'report-phishing': {
      if (!hasTarget) return true;
      const junk = requireSpecialFolder('Junk', 'Junk');
      if (!junk) return true;
      void moveWithUndo(resolveTargets(detail, activeEmail), {
        folderId: junk.id,
        folderName: junk.displayName,
        verb: 'Move',
        toastTitle: detail.action === 'report-junk' ? 'Reported as junk' : 'Reported as phishing',
        toastType: 'info',
      });
      return true;
    }

    case 'block-sender': {
      const sender = detail.senderAddress || activeEmail?.fromAddress;
      const result = blockSender(sender, detail.targetEmail ?? activeEmail);
      toastStore.addToast(
        result
          ? { title: 'Sender blocked', description: result, type: 'warning' }
          : { title: 'Cannot block sender', description: 'This message has no valid sender address.', type: 'error' }
      );
      return true;
    }

    case 'block-domain': {
      const sender = detail.senderAddress || activeEmail?.fromAddress || '';
      const result = blockDomain(sender, detail.targetEmail ?? activeEmail);
      toastStore.addToast(
        result
          ? { title: 'Domain blocked', description: result, type: 'warning' }
          : { title: 'Cannot block domain', description: 'This message has no valid sender address.', type: 'error' }
      );
      return true;
    }

    case 'allow-sender': {
      const sender = detail.senderAddress || activeEmail?.fromAddress;
      const result = allowSender(sender, detail.targetEmail ?? activeEmail);
      toastStore.addToast(
        result
          ? { title: 'Sender allowed', description: result, type: 'success' }
          : { title: 'Cannot allow sender', description: 'This message has no valid sender address.', type: 'error' }
      );
      return true;
    }

    case 'mute-conversation':
      if (activeEmail) toggleConversationMute(activeEmail);
      return true;

    case 'find-conversation': {
      const cleanSubject = activeEmail?.subject.replace(/^\s*((re|fwd|fw)\s*:\s*)+/i, '').trim();
      if (cleanSubject) {
        runSearch(`subject:"${cleanSubject.replace(/"/g, ' ').trim()}"`);
        toastStore.addToast({ title: 'Filtering Conversation', description: `Showing messages related to: ${cleanSubject}`, type: 'info' });
      }
      return true;
    }

    case 'find-from-sender': {
      const sender = detail.senderAddress || activeEmail?.fromAddress;
      if (sender) {
        runSearch(`from:${sender}`);
        toastStore.addToast({ title: 'Filtering Sender', description: `Showing messages from: ${sender}`, type: 'info' });
      }
      return true;
    }

    case 'create-task':
      createTaskFromEmail(activeEmail);
      return true;

    case 'add-contact':
      if (activeEmail) void saveSenderToContacts(activeEmail);
      return true;

    case 'export-eml':
      if (activeEmail) void exportMessageAsEml(activeEmail);
      return true;

    case 'view-source':
      if (activeEmail) openMessageInspector(activeEmail);
      return true;

    default:
      return false;
  }
}
