import { Check } from '@/components/ui/icons';
import type { ContextMenuItem } from '@/components/ui/ContextMenu';
import { BUILT_IN_TABS, tabForSender, type InboxTab } from '@/lib/inboxTabs';
import { classifyEmail } from '@/lib/mailClassifier';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { useToastStore } from '@/stores/useToastStore';
import type { MailMessageMetadata } from '@/types';

export function buildTabItems(email: MailMessageMetadata): ContextMenuItem[] {
  const sender = email.fromAddress?.trim().toLowerCase();
  if (!sender) return [];
  const { customTabs, senderOverrides } = useInboxWorkflowStore.getState();
  const tabs: InboxTab[] = [...BUILT_IN_TABS, ...customTabs];
  const domain = sender.slice(sender.lastIndexOf('@'));
  const current = classifyEmail(email, senderOverrides);
  const domainTab = tabForSender(domain, senderOverrides);

  const assign = (pattern: string, name: string, tab: InboxTab) => {
    const store = useInboxWorkflowStore.getState();
    if (pattern === domain) store.removeSenderRule(sender);
    store.setSenderCategory(pattern, tab.id);
    useToastStore.getState().addToast({
      title: `Shown in ${tab.label}`,
      description: `Mail from ${name} now shows in the ${tab.label} tab.`,
      type: 'success',
    });
  };

  return [
    { label: sender, heading: true },
    ...tabs.map((tab) => ({
      label: tab.label,
      icon: tab.id === current ? Check : undefined,
      onClick: () => assign(sender, sender, tab),
    })),
    { divider: true, label: '' },
    { label: `Everyone at ${domain}`, heading: true },
    ...tabs.map((tab) => ({
      label: tab.label,
      icon: tab.id === domainTab ? Check : undefined,
      onClick: () => assign(domain, `*${domain}`, tab),
    })),
    { divider: true, label: '' },
    { label: 'Manage tabs…', onClick: () => window.location.assign('/settings/mail/inbox-tabs') },
  ];
}
