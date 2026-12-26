'use client';

import React from 'react';
import { AlarmClock, BellOff, Clock, CloudOff, Hourglass, Newspaper, UserRoundSearch } from '@/components/ui/icons';
import { useOutboxStore } from '@/stores/useOutboxStore';
import { useMailToolsStore } from '@/stores/useMailToolsStore';
import { useMailToolCounts } from '../tools/MailToolsModal';
import { SidebarNavRow } from './SidebarNavRow';

/** Queues (scheduled, outbox) and mail tools (snoozed, waiting on, newsletters, muted). */
export function SidebarMailTools() {
  const items = useOutboxStore((s) => s.items);
  const openQueue = useOutboxStore((s) => s.openModal);
  const openTool = useMailToolsStore((s) => s.open);
  const attention = useMailToolsStore((s) => s.attention);
  const counts = useMailToolCounts();

  return (
    <div className="space-y-0.5">
      <SidebarNavRow
        icon={Clock}
        iconClassName="text-accent-fg"
        label="Scheduled"
        count={items.filter((i) => i.status === 'scheduled').length}
        onClick={() => openQueue('scheduled')}
      />
      <SidebarNavRow
        icon={CloudOff}
        iconClassName="text-amber-500"
        label="Outbox"
        count={items.filter((i) => i.status === 'outbox').length}
        onClick={() => openQueue('outbox')}
      />
      <SidebarNavRow
        icon={AlarmClock}
        iconClassName="text-amber-500"
        label="Snoozed"
        count={counts.snoozed}
        onClick={() => openTool('snoozed')}
      />
      <SidebarNavRow
        icon={Hourglass}
        iconClassName="text-violet-500"
        label="Waiting on"
        count={counts.waiting}
        attention={attention.includes('waiting')}
        onClick={() => openTool('waiting')}
      />
      <SidebarNavRow icon={Newspaper} iconClassName="text-emerald-500" label="Newsletters" onClick={() => openTool('newsletters')} />
      <SidebarNavRow icon={BellOff} iconClassName="text-neutral-500" label="Muted" count={counts.muted} onClick={() => openTool('muted')} />
      <SidebarNavRow
        icon={UserRoundSearch}
        iconClassName="text-sky-500"
        label="Screener"
        count={counts.screener}
        onClick={() => openTool('screener')}
      />
    </div>
  );
}
