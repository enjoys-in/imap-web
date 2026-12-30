'use client';

import React, { useId } from 'react';
import { cn } from '@/lib/utils';
import { ThemedSelect } from '@/components/ui/ThemedSelect';

interface RowTextProps {
  label: React.ReactNode;
  description?: React.ReactNode;
}

function RowText({ label, description }: RowTextProps) {
  return (
    <div className="min-w-0 pr-4">
      <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">{label}</span>
      {description && <span className="text-neutral-500 dark:text-neutral-400 text-[0.6875rem] block mt-0.5">{description}</span>}
    </div>
  );
}

interface SettingsToggleProps extends RowTextProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** A label + description with a switch on the right. */
export function SettingsToggle({ label, description, checked, onChange, disabled }: SettingsToggleProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn('flex items-start justify-between gap-3', disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer')}
    >
      <RowText label={label} description={description} />
      <span className="relative inline-flex shrink-0 mt-0.5">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="w-8 h-[18px] rounded-full bg-neutral-300 dark:bg-neutral-700 peer-checked:bg-accent transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent/50" />
        <span className="absolute top-[3px] left-[3px] w-3 h-3 rounded-full bg-white shadow transition-transform peer-checked:translate-x-[14px]" />
      </span>
    </label>
  );
}

interface SettingsFieldProps extends RowTextProps {
  /** The control: a select, input, button… */
  children: React.ReactNode;
  /** Put the control under the text instead of on the right. */
  stacked?: boolean;
}

/** A label + description with any control. */
export function SettingsField({ label, description, children, stacked }: SettingsFieldProps) {
  return (
    <div className={cn('flex gap-3', stacked ? 'flex-col' : 'flex-col sm:flex-row sm:items-center sm:justify-between')}>
      <RowText label={label} description={description} />
      <div className={cn('shrink-0', stacked && 'w-full')}>{children}</div>
    </div>
  );
}

export const SETTINGS_INPUT_CLASS =
  'h-8 px-2.5 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-accent';

export const SETTINGS_BUTTON_CLASS =
  'h-8 px-3 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated hover:bg-neutral-100 dark:hover:bg-hover text-xs font-medium text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

interface SettingsSelectProps<T extends string | number> {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}

/** A drop-down typed to its option values, drawn in the app's theme (ThemedSelect). */
export function SettingsSelect<T extends string | number>({
  value,
  options,
  onChange,
  disabled,
  className,
}: SettingsSelectProps<T>) {
  return (
    <ThemedSelect
      value={value}
      options={options}
      onChange={onChange}
      disabled={disabled}
      className={cn(SETTINGS_INPUT_CLASS, 'min-w-40', className)}
    />
  );
}
