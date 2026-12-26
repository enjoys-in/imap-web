'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

/**
 * Buttons and dropdowns for the compose formatting toolbar. They keep focus
 * (and the text selection) in the editor: mousedown is cancelled, and menus
 * render in a portal so the scrolling toolbar does not clip them.
 */

const keepFocus = (e: React.MouseEvent) => e.preventDefault();

export const toolbarButtonClass =
  'p-1 rounded text-neutral-700 dark:text-neutral-300 transition-colors flex items-center gap-0.5 shrink-0 cursor-pointer hover:bg-neutral-200 dark:hover:bg-[#383838] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent';
const activeClass = 'bg-[#0078d4]/15 text-[#0078d4] dark:bg-[#0078d4]/25 dark:text-[#4aa3ff]';

interface ToolbarButtonProps {
  title: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function ToolbarButton({ title, onClick, active, disabled, className, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={keepFocus}
      onClick={onClick}
      className={cn(toolbarButtonClass, active && activeClass, className)}
    >
      {children}
    </button>
  );
}

export const ToolbarDivider = () => <div className="w-px h-4 bg-neutral-300 dark:bg-neutral-700 mx-1 shrink-0" />;

interface ToolbarMenuProps {
  title: string;
  /** Trigger content; a chevron is added. */
  label: React.ReactNode;
  disabled?: boolean;
  active?: boolean;
  width?: number;
  /** Menu content; call `close` after acting. */
  children: (close: () => void) => React.ReactNode;
}

export function ToolbarMenu({ title, label, disabled, active, width = 200, children }: ToolbarMenuProps) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = () => setPos(null);

  const toggle = () => {
    if (pos) return close();
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({ top: rect.bottom + 4, left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) });
  };

  useEffect(() => {
    if (!pos) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) setPos(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPos(null);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [pos]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        title={title}
        aria-label={title}
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        disabled={disabled}
        onMouseDown={keepFocus}
        onClick={toggle}
        className={cn(toolbarButtonClass, (active || pos) && activeClass)}
      >
        {label}
        <ChevronDown className="w-2.5 h-2.5 opacity-60" />
      </button>
      {pos &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            onMouseDown={keepFocus}
            style={{ top: pos.top, left: pos.left, width }}
            className="fixed z-[60] py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] shadow-xl text-xs text-neutral-800 dark:text-neutral-200"
          >
            {children(close)}
          </div>,
          document.body
        )}
    </>
  );
}

interface ToolbarMenuItemProps {
  label: React.ReactNode;
  onSelect: () => void;
  checked?: boolean;
  hint?: string;
  disabled?: boolean;
}

export function ToolbarMenuItem({ label, onSelect, checked, hint, disabled }: ToolbarMenuItemProps) {
  return (
    <button
      type="button"
      role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className="w-full px-3 py-1.5 flex items-center gap-2 text-left hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <span className="w-3.5 shrink-0">{checked && <Check className="w-3.5 h-3.5 text-[#0078d4]" />}</span>
      <span className="flex-1 min-w-0 truncate">{label}</span>
      {hint && <span className="text-[10px] text-neutral-400">{hint}</span>}
    </button>
  );
}
