'use client';

import React from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Pencil, Trash2 } from '@/components/ui/icons';
import { SettingsToggle } from '@/components/settings/ui';
import { describeAction, describeCondition } from '@/lib/mailFilters/ruleMatcher';
import type { MailRule } from '@/lib/mailFilters/ruleTypes';

interface RuleListItemProps {
  rule: MailRule;
  isFirst: boolean;
  isLast: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (direction: -1 | 1) => void;
}

const ICON_BUTTON =
  'p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed';

export function RuleListItem({ rule, isFirst, isLast, onToggle, onEdit, onDelete, onMove }: RuleListItemProps) {
  const joiner = rule.match === 'any' ? ' or ' : ' and ';
  return (
    <div className="flex items-start gap-3">
      <div className="flex-1 min-w-0">
        <SettingsToggle
          label={rule.name}
          description={
            <span className="flex flex-wrap items-center gap-1.5">
              <span>{rule.conditions.map(describeCondition).join(joiner)}</span>
              <ArrowRight className="w-3 h-3 opacity-60" />
              <span className="font-medium text-[#0078d4]">{rule.actions.map(describeAction).join(', ')}</span>
              {rule.allAccounts && <span className="text-neutral-400">· all inboxes</span>}
              {rule.onlyWhenAutoReply && <span className="text-neutral-400">· only while automatic replies are on</span>}
              {rule.stopProcessing && <span className="text-neutral-400">· stops further rules</span>}
            </span>
          }
          checked={rule.enabled}
          onChange={onToggle}
        />
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        <button type="button" onClick={() => onMove(-1)} disabled={isFirst} className={ICON_BUTTON} aria-label="Run earlier" title="Run earlier">
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={isLast} className={ICON_BUTTON} aria-label="Run later" title="Run later">
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={onEdit} className={ICON_BUTTON} aria-label={`Edit ${rule.name}`} title="Edit">
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={onDelete} className={`${ICON_BUTTON} hover:!text-red-500`} aria-label={`Delete ${rule.name}`} title="Delete">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
