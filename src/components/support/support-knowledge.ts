import type { KeywordRoute } from '@enjoys/react-chatbot-plugin';

/**
 * What the support chat knows about AirSend (the web IMAP client): one answer
 * per topic, linking to the page that helps. Typed questions reach the same
 * answers through keyword routes. The chat makes Markdown links clickable only
 * for this site, so links are built from the current origin.
 */

export const SUPPORT_EMAIL = 'mullayam06@outlook.com';

const site = (path: string) => `${typeof window === 'undefined' ? 'https://airsend.in' : window.location.origin}${path}`;

/** A Markdown link to a page of this app. */
export const link = (label: string, path: string) => `[${label}](${site(path)})`;
const settings = (label: string, path: string) => link(`Settings › ${label}`, `/settings/${path}`);

export type TopicId =
  | 'accounts'
  | 'sync'
  | 'compose'
  | 'signatures'
  | 'rules'
  | 'search'
  | 'calendar'
  | 'contacts'
  | 'verified'
  | 'appearance'
  | 'notifications'
  | 'offline'
  | 'privacy'
  | 'shortcuts';

export interface Topic {
  title: string;
  lines: string[];
}

export const TOPICS: Record<TopicId, Topic> = {
  accounts: {
    title: '📬 Add a mail account',
    lines: [
      'AirSend works with any IMAP/SMTP mailbox: AirSend, Gmail, Outlook, Yahoo, Zoho, iCloud or your own server.',
      '• Sign in with your email address: the servers are found for you; if not, enter them yourself (IMAP 993 SSL, SMTP 465 SSL or 587 STARTTLS).',
      '• **Gmail, Yahoo, iCloud:** use an **app password** (made in your provider’s security settings), not your normal password.',
      `• More accounts and their servers: ${settings('Accounts', 'accounts')}.`,
    ],
  },
  sync: {
    title: '🔄 Sync & missing mail',
    lines: [
      'New mail arrives live while AirSend is open; folders also refresh when you open them.',
      `• **Sync all folders now** and the sync frequency: ${settings('Accounts', 'accounts')} › the account › **Sync**.`,
      '• Mail still missing? Check the folder on your provider’s own site: AirSend shows what the IMAP server has.',
      '• Sign-in errors after a password change: sign in again with the new (app) password.',
    ],
  },
  compose: {
    title: '✏️ Writing & sending',
    lines: [
      '• **Schedule send** and **Send & archive** are under the arrow next to Send; you can undo a send for a few seconds.',
      '• Templates, signatures, voice dictation and suggested meeting times are in the compose toolbar.',
      '• Large files: attachments over your server’s limit are refused by your mail provider, not by AirSend.',
      `• Defaults (font, reply behaviour): ${settings('Mail › Compose and reply', 'mail/compose')}.`,
    ],
  },
  signatures: {
    title: '🖋️ Signatures',
    lines: [
      `Make them in ${settings('Accounts › Signatures', 'accounts/signatures')}: type one with the toolbar, or **paste** one`,
      'copied from a web page, Word, Gmail or a signature generator. **HTML** edits or takes the code.',
      '• Pick a default for new mail and one for replies, per account; the compose toolbar inserts any other.',
    ],
  },
  rules: {
    title: '🧭 Rules, filters & spam',
    lines: [
      `• Sort, move, flag or delete incoming mail automatically: ${settings('Mail › Rules & filters', 'mail/rules')}.`,
      `• Junk handling and blocked senders: ${settings('Mail › Spam & Junk filter', 'mail/junk')}.`,
      `• Out of office: ${settings('Accounts › Automatic replies', 'accounts/auto-replies')}.`,
    ],
  },
  search: {
    title: '🔎 Search',
    lines: [
      'Type in the search box at the top; operators narrow it down:',
      '`from:` `to:` `subject:` `has:attachment` `is:unread` `is:flagged` `domain:` `since:` `before:` `body:`',
      `• All folders or only the current one, and search history: ${settings('General › Search', 'general/search')}.`,
    ],
  },
  calendar: {
    title: '📅 Calendar & CalDAV',
    lines: [
      `Your calendar is in ${link('Calendar', '/calendar')}. Invitations can go through AirSend’s server or your account’s SMTP.`,
      '• **Phone, Mac, Thunderbird:** connect over CalDAV with an **app password**; the server address and steps are in',
      `  ${settings('Calendar', 'calendar')} › *Use AirSend Calendar & Contacts in other apps*.`,
      '• Changes sync on a schedule (every 5 minutes by default) and when AirSend opens; **Sync** refreshes now.',
    ],
  },
  contacts: {
    title: '👥 Contacts & CardDAV',
    lines: [
      `Your address book is in ${link('People', '/people')}; it syncs with your CardDAV contacts.`,
      `• Sync frequency and **Sync now**: ${settings('Contacts', 'contacts')}. The server’s copy wins; contacts only on this device stay.`,
      '• Import or export vCards (.vcf) from People.',
    ],
  },
  verified: {
    title: '✅ The blue verified tick',
    lines: [
      'The tick next to a sender means the mail passed **DMARC**: the sender’s domain publishes a DMARC record and a DKIM',
      'or SPF check passed for that same domain (exactly that domain when the record asks for it). It is never shown in Junk.',
      '• AirSend mailboxes get it from AirSend’s mail server; other providers when the mail is opened (DKIM checked by AirSend).',
      '• No tick does not mean spam: many senders simply don’t publish DMARC.',
    ],
  },
  appearance: {
    title: '🎨 Themes & layout',
    lines: [
      `Theme, accent colour, font, density and the reading pane: ${settings('General › Appearance', 'general/appearance')}.`,
      '• Light, dark, follow the system or switch on a schedule; the sun/moon button in the header switches at once.',
    ],
  },
  notifications: {
    title: '🔔 Notifications',
    lines: [
      `Desktop and push notifications, sounds, VIPs and quiet hours: ${settings('General › Notifications', 'general/notifications')}.`,
      '• Nothing shows? Allow notifications for this site in your browser, then turn them on there.',
    ],
  },
  offline: {
    title: '📴 Offline & install',
    lines: [
      'Install AirSend as an app from your browser’s menu (**Install app** / **Add to Home screen**).',
      `• Read recent mail and queue sends without a connection: ${settings('General › Offline', 'general/offline')}.`,
    ],
  },
  privacy: {
    title: '🛡️ Privacy & sender pictures',
    lines: [
      '• Remote images are blocked until you allow them for a message or a sender.',
      `• Sender pictures (favicons, BIMI logos) need *Connected experiences*: ${settings('General › Privacy and data', 'general/privacy')}.`,
      '• Your password stays with your mail server; AirSend keeps only a session.',
    ],
  },
  shortcuts: {
    title: '⌨️ Keyboard shortcuts',
    lines: [
      'Press **?** anywhere for the list of keyboard shortcuts, and **Ctrl/⌘ + K** for the command palette.',
      `• Customise the quick actions on each message: ${settings('Mail › Customize actions', 'mail/customize-actions')}.`,
    ],
  },
};

/** A topic as one Markdown message. */
export const topicText = (id: TopicId) => [`**${TOPICS[id].title}**`, '', ...TOPICS[id].lines].join('\n');

/** Whole words only (the plugin's default "contains" would fire "plan" on "explanation"). */
const words = (...w: string[]) => [`\\b(${w.join('|')})\\b`];

const toStep = (patterns: string[], next: string, priority = 0): KeywordRoute => ({ patterns, matchType: 'regex', next, priority });
const reply = (patterns: string[], response: string, priority = 0): KeywordRoute => ({ patterns, matchType: 'regex', response, priority });

export function supportKeywords(): KeywordRoute[] {
  return [
    toStep(words('bugs?', 'broken', 'crash(es|ed)?', 'not working', "doesn'?t work", 'report (a|an) (bug|issue|problem)'), 'bug', 6),
    toStep(words('human', 'agent', 'person', 'someone', 'talk to', 'speak to', 'contact( support)?', 'email you'), 'contact', 5),
    toStep(words('feature request', 'suggest(ion)?', 'would be nice', 'idea'), 'feature', 5),
    toStep(words('verified', 'tick', 'blue check', 'dmarc', 'dkim', 'spf', 'badge'), 'verified', 4),
    toStep(words('signatures?'), 'signatures', 3),
    toStep(words('caldav', 'calendars?', 'events?', 'invit(e|es|ation|ations)', 'rsvp', 'meetings?'), 'calendar', 3),
    toStep(words('carddav', 'contacts?', 'address book', 'people', 'vcard', 'vcf'), 'contacts', 3),
    toStep(words('add (an |another )?account', 'imap', 'smtp', 'gmail', 'outlook', 'yahoo', 'icloud', 'zoho', 'app password', 'ports?', 'sign ?in', 'log ?in'), 'accounts', 2),
    toStep(words('sync(ing|ed)?', 'missing', 'not (showing|arriving|loading)', 'refresh', 'new mail'), 'sync', 2),
    toStep(words('rules?', 'filters?', 'spam', 'junk', 'block(ed)?', 'vacation', 'out of office', 'auto.?reply'), 'rules', 2),
    toStep(words('search', 'find', 'operators?'), 'search', 2),
    toStep(words('schedul(e|ed|ing)', 'send later', 'undo', 'templates?', 'dictat(e|ion)', 'attach(ment|ments)?', 'compose', 'write'), 'compose', 1),
    toStep(words('themes?', 'dark mode', 'light mode', 'font', 'colou?rs?', 'accent', 'layout', 'density'), 'appearance', 1),
    toStep(words('notifications?', 'push', 'sounds?', 'quiet hours'), 'notifications', 1),
    toStep(words('offline', 'install', 'pwa', 'app'), 'offline', 1),
    toStep(words('privacy', 'images?', 'tracking', 'favicons?', 'logos?', 'pictures?'), 'privacy', 1),
    toStep(words('shortcuts?', 'keyboard', 'hotkeys?', 'command palette'), 'shortcuts', 1),
    reply(words('support email', 'email address'), `📝 Write to **${SUPPORT_EMAIL}**, or choose **Contact support**.`, -2),
  ];
}
