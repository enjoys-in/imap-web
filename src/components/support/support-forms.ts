import type { FlowActionResult, FlowQuickReply, FlowStep, FormFieldConfig, FormFieldOption } from '@enjoys/react-chatbot-plugin';
import { emailsApi } from '@/lib/api';
import { getClientConfig } from '@/config/clientConfig';
import { SUPPORT_EMAIL } from './support-knowledge';

/**
 * The chat's forms: contact support, report a bug, suggest a feature. A request
 * is sent as an email from the signed-in mail account to AirSend support, so
 * the reply comes back to that mailbox (it shows in Sent too). Only harmless
 * facts go along: app version, page path, browser and OS, language.
 */

export interface SupportUser {
  name: string;
  email: string;
}

type FormKind = 'contact' | 'bug' | 'feature';

const MENU_REPLY: FlowQuickReply = { label: '◀ Main menu', value: 'menu', next: 'menu' };

const options = (...pairs: [string, string][]): FormFieldOption[] => pairs.map(([value, label]) => ({ value, label }));

const CATEGORIES = options(
  ['account', 'Adding or signing in to an account'],
  ['mail', 'Mail & sync'],
  ['calendar', 'Calendar & contacts'],
  ['settings', 'Settings & appearance'],
  ['other', 'Something else'],
);
const AREAS = options(['mail', 'Mail'], ['calendar', 'Calendar'], ['contacts', 'Contacts'], ['settings', 'Settings'], ['other', 'Other']);
const SEVERITIES = options(
  ['blocking', '🔴 It stops me from working'],
  ['major', '🟠 Something’s wrong, but I can work around it'],
  ['minor', '🟢 Minor or cosmetic'],
);

const shortText = (name: string, label: string, placeholder?: string): FormFieldConfig => ({
  name,
  type: 'text',
  label,
  placeholder,
  required: true,
  validation: { minLength: 3, maxLength: 120, message: 'Write 3 to 120 characters' },
});
const longText = (name: string, label: string, placeholder?: string): FormFieldConfig => ({
  name,
  type: 'textarea',
  label,
  placeholder,
  required: true,
  validation: { minLength: 10, maxLength: 5000, message: 'Write at least 10 characters' },
});

const sendStep = (kind: FormKind): FlowStep => ({
  id: `${kind}-send`,
  asyncAction: { handler: `submit-${kind}`, loadingMessage: 'Sending…', onSuccess: 'sent', onError: `${kind}-failed` },
});
const failedStep = (kind: FormKind): FlowStep => ({
  id: `${kind}-failed`,
  message: `❌ Sorry, that didn't go through. Try again, or email us at **${SUPPORT_EMAIL}**.`,
  quickReplies: [{ label: '🔄 Try again', value: 'retry', next: `${kind}-send` }, MENU_REPLY],
});

export function supportFormSteps(user: SupportUser): FlowStep[] {
  const from = user.email ? ` from **${user.email}**` : '';
  return [
    {
      id: 'contact',
      message: `📝 Tell us what's going on. It's sent as an email${from}, and we reply there.`,
      form: {
        id: 'contact',
        title: 'Contact support',
        fields: [
          { name: 'contact_category', type: 'select', label: 'About', required: true, options: CATEGORIES },
          shortText('contact_subject', 'Subject', 'e.g. My Gmail account won’t sync'),
          longText('contact_message', 'Message', 'What happened, and what did you expect?'),
        ],
        submitLabel: 'Send',
        persist: false,
      },
      next: 'contact-send',
    },
    {
      id: 'bug',
      message: `🐞 Report a bug. It's sent as an email${from} with your app version and browser.`,
      form: {
        id: 'bug',
        title: 'Report a bug',
        fields: [
          { name: 'bug_area', type: 'select', label: 'Where', required: true, options: AREAS },
          { name: 'bug_severity', type: 'radio', label: 'How bad is it?', required: true, options: SEVERITIES },
          shortText('bug_title', 'What went wrong, in a few words', 'e.g. Calendar invite not sent'),
          longText('bug_steps', 'Steps to make it happen', '1. Open … 2. Click … 3. See …'),
        ],
        submitLabel: 'Send report',
        persist: false,
      },
      next: 'bug-send',
    },
    {
      id: 'feature',
      message: '💡 What would make AirSend better for you?',
      form: {
        id: 'feature',
        title: 'Suggest a feature',
        fields: [
          { name: 'feature_area', type: 'select', label: 'Area', required: true, options: AREAS },
          shortText('feature_title', 'Your idea in a few words', 'e.g. Snooze until a date'),
          longText('feature_problem', 'What would it help you do?', 'The problem it solves, and how you’d use it'),
        ],
        submitLabel: 'Send',
        persist: false,
      },
      next: 'feature-send',
    },
    sendStep('contact'),
    sendStep('bug'),
    sendStep('feature'),
    failedStep('contact'),
    failedStep('bug'),
    failedStep('feature'),
    {
      id: 'sent',
      message: 'Anything else I can help with?',
      quickReplies: [MENU_REPLY, { label: "👍 That's all, thanks", value: 'done' }],
    },
  ];
}

function browserAndOs(): string {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const pick = (re: RegExp, name: string) => {
    const m = re.exec(ua);
    return m ? `${name} ${m[1]}` : null;
  };
  const browser =
    pick(/Edg\/(\d+)/, 'Edge') ??
    pick(/OPR\/(\d+)/, 'Opera') ??
    pick(/Firefox\/(\d+)/, 'Firefox') ??
    pick(/Chrome\/(\d+)/, 'Chrome') ??
    pick(/Version\/(\d+)[\d.]* .*Safari/, 'Safari') ??
    'Unknown browser';
  const os = /Windows NT/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad|iPod/.test(ua)
        ? 'iOS'
        : /Mac OS X/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Unknown OS';
  return `${browser} on ${os}`;
}

const labelOf = (list: FormFieldOption[], value: unknown) => list.find((o) => o.value === value)?.label ?? String(value ?? '');

function compose(kind: FormKind, d: Record<string, unknown>): { subject: string; rows: [string, string][] } {
  const s = (key: string) => String(d[key] ?? '').trim();
  switch (kind) {
    case 'bug':
      return {
        subject: `[Bug] ${s('bug_title')}`,
        rows: [
          ['Where', labelOf(AREAS, d.bug_area)],
          ['Severity', labelOf(SEVERITIES, d.bug_severity)],
          ['Steps', s('bug_steps')],
        ],
      };
    case 'feature':
      return {
        subject: `[Idea] ${s('feature_title')}`,
        rows: [
          ['Area', labelOf(AREAS, d.feature_area)],
          ['What it would help with', s('feature_problem')],
        ],
      };
    default:
      return {
        subject: `[Support] ${s('contact_subject')}`,
        rows: [
          ['About', labelOf(CATEGORIES, d.contact_category)],
          ['Message', s('contact_message')],
        ],
      };
  }
}

async function send(kind: FormKind, data: Record<string, unknown>, user: SupportUser): Promise<FlowActionResult> {
  const { subject, rows } = compose(kind, data);
  const context: [string, string][] = [
    ['App', `AirSend IMAP web ${getClientConfig().appVersion ?? ''}`.trim()],
    ['Page', typeof window === 'undefined' ? '' : window.location.pathname],
    ['Browser', browserAndOs()],
    ['Language', typeof navigator === 'undefined' ? '' : navigator.language],
    ['From', user.name ? `${user.name} <${user.email}>` : user.email],
  ];
  const text = [...rows, ['', ''] as [string, string], ...context]
    .map(([k, v]) => (k ? (v.includes('\n') ? `${k}:\n${v}` : `${k}: ${v}`) : ''))
    .join('\n');
  const res = await emailsApi.sendEmail({ to: SUPPORT_EMAIL, subject, bodyText: text });
  if (!res.success) return { status: 'error', message: `❌ ${res.message}` };
  return { status: 'success', message: `✅ **Sent!** We'll reply to **${user.email}**, usually within a day.` };
}

/** The chat's `actionHandlers`: one per form. */
export function supportActions(user: SupportUser) {
  const handler = (kind: FormKind) => (data: Record<string, unknown>) => send(kind, data, user);
  return { 'submit-contact': handler('contact'), 'submit-bug': handler('bug'), 'submit-feature': handler('feature') };
}
