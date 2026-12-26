import { localDateStamp } from '@/lib/export/download';
import { useRightAppsStore } from '@/stores/useRightAppsStore';
import type { MailMessageMetadata } from '@/types';

const FRIDAY = 5;
const MONDAY = 1;

function daysUntil(weekday: number, from: Date): number {
  return (weekday - from.getDay() + 7) % 7;
}

export function flagDueDate(label: string, now = new Date()): Date | null {
  const offsets: Record<string, number> = {
    Today: 0,
    Tomorrow: 1,
    'This week': daysUntil(FRIDAY, now),
    'Next week': daysUntil(MONDAY, now) || 7,
  };
  const offset = offsets[label];
  if (offset === undefined) return null;
  const due = new Date(now);
  due.setDate(due.getDate() + offset);
  return due;
}

const taskTitle = (email: MailMessageMetadata): string =>
  `Follow up: ${email.subject || '(No subject)'}${email.fromName ? ` — ${email.fromName}` : ''}`;

const openTask = (email: MailMessageMetadata) =>
  useRightAppsStore.getState().todos.find((todo) => !todo.completed && todo.title === taskTitle(email));

export function scheduleFollowUpTask(email: MailMessageMetadata, due: Date): void {
  const apps = useRightAppsStore.getState();
  const existing = openTask(email);
  if (existing) apps.updateTodoDueDate(existing.id, localDateStamp(due));
  else apps.addTodo(taskTitle(email), localDateStamp(due));
}

export function clearFollowUpTask(email: MailMessageMetadata): void {
  const existing = openTask(email);
  if (existing) useRightAppsStore.getState().deleteTodo(existing.id);
}
