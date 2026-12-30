import type { FlowConfig, FlowQuickReply, FlowStep } from '@enjoys/react-chatbot-plugin';
import { supportFormSteps, type SupportUser } from './support-forms';
import { topicText, TOPICS, type TopicId } from './support-knowledge';

/** The conversation: a topic menu answered from support-knowledge.ts, and the forms of support-forms.ts. */

const topic = (id: TopicId, label?: string): FlowQuickReply => ({ label: label ?? TOPICS[id].title, value: id, next: id });

const MENU: FlowQuickReply[] = [
  topic('accounts'),
  topic('sync'),
  topic('signatures'),
  topic('calendar'),
  topic('contacts'),
  topic('verified'),
  { label: '➕ More topics', value: 'more', next: 'more' },
  { label: '🐞 Report a bug', value: 'bug', next: 'bug' },
  { label: '🙋 Contact support', value: 'contact', next: 'contact' },
];

const MORE: FlowQuickReply[] = [
  topic('compose'),
  topic('rules'),
  topic('search'),
  topic('appearance'),
  topic('notifications'),
  topic('offline'),
  topic('privacy'),
  topic('shortcuts'),
  { label: '💡 Suggest a feature', value: 'feature', next: 'feature' },
  { label: '◀ Main menu', value: 'menu', next: 'menu' },
];

const AFTER_ANSWER: FlowQuickReply[] = [
  { label: '◀ Main menu', value: 'menu', next: 'menu' },
  { label: '📝 Contact support', value: 'contact', next: 'contact' },
  { label: "👍 That's all, thanks", value: 'done' },
];

const answerStep = (id: TopicId): FlowStep => ({ id, message: topicText(id), quickReplies: AFTER_ANSWER });

export const SUPPORT_GREETING = '👋 Hello! Pick a topic below, or type your question.';

export const supportFallback = (): string =>
  "🤖 I'm not sure about that one. Pick a topic from the menu, or choose **Contact support** and our team will reply by email.";

export function buildSupportFlow(user: SupportUser): FlowConfig {
  const hello = user.name ? `Hi ${user.name.split(' ')[0]}! 👋` : 'Hi! 👋';
  return {
    startStep: 'greeting',
    steps: [
      { id: 'greeting', message: `${hello} I'm the **AirSend** assistant. What can I help you with?`, quickReplies: MENU },
      { id: 'menu', message: 'What else can I help you with?', quickReplies: MENU },
      { id: 'more', message: "Here's everything I can answer:", quickReplies: MORE },
      ...(Object.keys(TOPICS) as TopicId[]).map(answerStep),
      ...supportFormSteps(user),
    ],
  };
}
