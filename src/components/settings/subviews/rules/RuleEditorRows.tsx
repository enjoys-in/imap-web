'use client';

import React from 'react';
import { X } from '@/components/ui/icons';
import { SETTINGS_INPUT_CLASS, SettingsSelect } from '@/components/settings/ui';
import {
  RULE_ACTION_LABELS,
  RULE_FIELD_LABELS,
  OPERATORS_BY_FIELD,
  RULE_OPERATOR_LABELS,
  needsValue,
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
const operatorOptions = (field: RuleField) =>
  OPERATORS_BY_FIELD[field].map((value: RuleOperator) => ({ value, label: operatorLabel(field, value) }));
const ATTACHMENT_OPTIONS = [
  { value: 'yes', label: 'is included' },
  { value: 'no', label: 'is not included' },
];
const PLACEHOLDERS: Partial<Record<RuleField, string>> = {
  from: 'name@example.com or @example.com',
  to: 'name@example.com or @example.com',
  domain: 'example.com',
  attachmentName: '.pdf or invoice',
};

function operatorLabel(field: RuleField, operator: RuleOperator): string {
  if (field === 'domain' && operator === 'equals') return 'is';
  if (field === 'domain' && operator === 'notContains') return 'is not';
  return RULE_OPERATOR_LABELS[operator];
}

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
      {condition.field === 'attachment' && (
        <SettingsSelect
          value={condition.value === 'no' ? 'no' : 'yes'}
          options={ATTACHMENT_OPTIONS}
          onChange={(value) => onChange({ value })}
          className="min-w-32"
        />
      )}
      {needsValue(condition.field) && (
        <>
          <SettingsSelect
            value={condition.operator}
            options={operatorOptions(condition.field)}
            onChange={(operator) => onChange({ operator })}
            className="min-w-32"
          />
          <input
            type="text"
            aria-label="Condition value"
            value={condition.value}
            onChange={(e) => onChange({ value: e.target.value })}
            placeholder={condition.operator === 'matches' ? '*invoice*' : PLACEHOLDERS[condition.field] ?? 'Text'}
            className={cn(SETTINGS_INPUT_CLASS, 'flex-1 min-w-40')}
          />
        </>
      )}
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
      {action.type === 'forward' && (
        <input
          type="text"
          inputMode="email"
          aria-label="Forward to"
          value={action.forwardTo?.join(', ') ?? ''}
          onChange={(e) => onChange({ forwardTo: [e.target.value] })}
          placeholder="name@example.com, other@example.com"
          className={cn(SETTINGS_INPUT_CLASS, 'flex-1 min-w-52')}
        />
      )}
      <RemoveButton onClick={onRemove} disabled={!canRemove} label="Remove action" />
      {action.type === 'reply' && (
        <textarea
          aria-label="Automatic reply"
          value={action.replyText ?? ''}
          onChange={(e) => onChange({ replyText: e.target.value })}
          placeholder="Thanks for your message. I will get back to you soon."
          rows={4}
          maxLength={10000}
          className={cn(SETTINGS_INPUT_CLASS, 'h-auto w-full py-2 resize-y')}
        />
      )}
    </div>
  );
}
