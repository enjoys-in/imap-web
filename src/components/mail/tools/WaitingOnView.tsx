'use client';

import React from 'react';
import { CheckCircle2, Hourglass, MessageSquareReply, X } from '@/components/ui/icons';
import { formatDistanceToNow } from 'date-fns';
import { selectWaiting, useFollowUpStore } from '@/stores/useFollowUpStore';
import { useComposeStore } from '@/stores';
import { ToolsEmptyState, ToolsRow, TOOL_BUTTON, TOOL_BUTTON_PRIMARY } from './ToolsPrimitives';

/** Sent messages waiting on a reply, overdue first, plus recently answered ones. */
export function WaitingOnView() {
  const items = useFollowUpStore((s) => s.items);
  const patch = useFollowUpStore((s) => s.patch);
  const remove = useFollowUpStore((s) => s.remove);
  const openNew = useComposeStore((s) => s.openNew);
  const updateFields = useComposeStore((s) => s.updateFields);

  const followUp = (to: string, subject: string) => {
    openNew();
    updateFields({ to, subject: /^re:/i.test(subject) ? subject : `Re: ${subject}` });
  };
  const waiting = selectWaiting(items);
  const answered = items.filter((i) => i.repliedAt).slice(0, 10);

  if (items.length === 0) {
    return (
      <ToolsEmptyState
        icon={Hourglass}
        title="You're not waiting on anyone"
        hint='Turn on "Remind me if no reply" when sending, or use it from a sent message, and unanswered emails show up here.'
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {waiting.map((item) => (
          <ToolsRow
            key={item.id}
            tone={item.overdue ? 'warning' : 'default'}
            title={item.subject || '(No subject)'}
            subtitle={`To ${item.to}`}
            meta={
              <>
                <span>Sent {formatDistanceToNow(new Date(item.sentAt), { addSuffix: true })}</span>
                <span>
                  {item.overdue ? 'No reply — overdue' : `Reminder ${formatDistanceToNow(new Date(item.remindAt), { addSuffix: true })}`}
                </span>
              </>
            }
            actions={
              <>
                <button
                  type="button"
                  className={TOOL_BUTTON_PRIMARY}
                  onClick={() => followUp(item.to, item.subject)}
                >
                  <MessageSquareReply className="w-3.5 h-3.5" />
                  <span>Follow up</span>
                </button>
                <button type="button" className={TOOL_BUTTON} title="Mark as answered" onClick={() => patch(item.id, { repliedAt: new Date().toISOString() })}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </button>
                <button type="button" className={TOOL_BUTTON} title="Stop tracking" onClick={() => remove(item.id)}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </>
            }
          />
        ))}
      </div>

      {answered.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[0.625rem] font-semibold uppercase tracking-wider text-neutral-400">Answered</p>
          {answered.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2 px-2 py-1 text-[0.6875rem] text-neutral-500">
              <span className="truncate">
                <CheckCircle2 className="inline w-3 h-3 mr-1 text-emerald-500" />
                {item.subject}
              </span>
              <button type="button" className="text-neutral-400 hover:text-red-500 cursor-pointer" onClick={() => remove(item.id)}>
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
