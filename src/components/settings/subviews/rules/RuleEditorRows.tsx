'use client';

import React from 'react';
import { X } from '@/components/ui/icons';
import { SETTINGS_INPUT_CLASS, SettingsSelect } from '@/components/settings/ui';
import {
  RULE_ACTION_LABELS,
  RULE_FIELD_LABELS,
  RULE_OPERATOR_LABELS,
  type RuleAction,
  type RuleActionType,
  type RuleCondition,
  type RuleField,
  type RuleOperator,
} from '@/lib/mailFilters/ruleTypes';
import type { MailFolder } from '@/types';
import { cn } from '@/lib/utils';

const options = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

const FIELD_OPTIONS = options<RuleField>(RULE_FIELD_LABELS);
const OPERATOR_OPTIONS = options<RuleOperator>(RULE_OPERATOR_LABELS);
const ACTION_OPTIONS = options<RuleActionType>(RULE_ACTION_LABELS);

function RemoveButton({ onClick, label, disabled }: { onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="p-1.5 rounded text-neutral-400 hover:text-red-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
    >
      <X className="w-3.5 h-3.5" />
    </button>
  );
}

interface ConditionRowProps {
  condition: RuleCondition;
  onChange: (patch: Partial<RuleCondition>) => void;
  onRemove: () => void;
  canRemove: boolean;
}

export function RuleConditionRow({ condition, onChange, onRemove, canRemove }: ConditionRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SettingsSelect value={condition.field} options={FIELD_OPTIONS} onChange={(field) => onChange({ field })} className="min-w-36" />
      <SettingsSelect
        value={condition.operator}
        options={OPERATOR_OPTIONS}
        onChange={(operator) => onChange({ operator })}
        className="min-w-32"
      />
      <input
        type="text"
        value={condition.value}
        onChange={(e) => onChange({ value: e.target.value })}
        placeholder={condition.field === 'from' || condition.field === 'to' ? 'name@example.com or @example.com' : 'Text'}
        className={cn(SETTINGS_INPUT_CLASS, 'flex-1 min-w-40')}
      />
      <RemoveButton onClick={onRemove} disabled={!canRemove} label="Remove condition" />
    </div>
  );
}

interface ActionRowProps {
  action: RuleAction;
  folders: readonly MailFolder[];
  onChange: (patch: Partial<RuleAction>) => void;
  onRemove: () => void;
  canRemove: boolean;
}

export function RuleActionRow({ action, folders, onChange, onRemove, canRemove }: ActionRowProps) {
  const folderOptions = [
    { value: '', label: 'Choose a folder…' },
    ...folders.map((f) => ({ value: f.id, label: f.displayName || f.fullName })),
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SettingsSelect value={action.type} options={ACTION_OPTIONS} onChange={(type) => onChange({ type })} className="min-w-44" />
      {action.type === 'move' && (
        <SettingsSelect
          value={action.folderId ?? ''}
          options={folderOptions}
          onChange={(folderId) => onChange({ folderId: folderId || undefined })}
          className="min-w-44"
        />
      )}
      <RemoveButton onClick={onRemove} disabled={!canRemove} label="Remove action" />
    </div>
  );
}
