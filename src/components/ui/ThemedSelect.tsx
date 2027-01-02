'use client';

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

export interface ThemedSelectOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
  /** Options with a group are listed under its heading (shown where the group starts). */
  group?: string;
  /** Tooltip of the option, e.g. why it can't be picked. */
  title?: string;
  /** What the closed box shows when this option is picked; default: its label. */
  triggerLabel?: React.ReactNode;
}

interface ThemedSelectProps<T extends string | number> {
  value: T;
  options: readonly ThemedSelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Classes for the closed box (border, size, background), as on a native <select>. */
  className?: string;
  /** Classes for the open list. */
  listClassName?: string;
  'aria-label'?: string;
  title?: string;
  id?: string;
  /**
   * Never take the focus (the compose toolbar: the text selection in the
   * editor must survive). The list opens and picks with the mouse only.
   */
  keepFocus?: boolean;
}

const MARGIN = 8;
const MAX_LIST = 280;

/**
 * A drop-down list drawn by the app instead of the browser, so its open list
 * follows the theme (the native list of a <select> is drawn by the operating
 * system and ignores the page's colours on Windows). Keyboard: Up/Down,
 * Home/End, Enter/Space, Escape, and typing a letter jumps to an option.
 */
export function ThemedSelect<T extends string | number>({
  value,
  options,
  onChange,
  disabled,
  className,
  listClassName,
  'aria-label': ariaLabel,
  title,
  id,
  keepFocus = false,
}: ThemedSelectProps<T>) {
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<React.CSSProperties>({});
  const typed = useRef({ text: '', at: 0 });

  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const selected = options[selectedIndex];

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(Math.max(rect.width, 160), vw - MARGIN * 2);
    const left = Math.max(MARGIN, Math.min(rect.left, vw - width - MARGIN));
    const below = vh - rect.bottom - MARGIN;
    const above = rect.top - MARGIN;
    const height = Math.min(MAX_LIST, options.length * 32 + 8);
    setPos(
      height > below && above > below
        ? { left, minWidth: width, bottom: vh - rect.top + 4, maxHeight: Math.min(MAX_LIST, above - 4) }
        : { left, minWidth: width, top: rect.bottom + 4, maxHeight: Math.min(MAX_LIST, below - 4) }
    );
  }, [options.length]);

  const openList = () => {
    if (disabled) return;
    setActive(selectedIndex);
    place();
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus && !keepFocus) triggerRef.current?.focus();
  };
  const pick = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    if (option.value !== value) onChange(option.value);
    close();
  };

  useLayoutEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (listRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onMove = () => place();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, place]);

  const step = (from: number, delta: number) => {
    for (let i = 1; i <= options.length; i++) {
      const next = (from + delta * i + options.length * i) % options.length;
      if (!options[next]?.disabled) return next;
    }
    return from;
  };

  const typeahead = (key: string) => {
    const now = Date.now();
    typed.current = { text: (now - typed.current.at > 700 ? '' : typed.current.text) + key.toLowerCase(), at: now };
    const start = open ? active : selectedIndex;
    const labelText = (o: ThemedSelectOption<T>) => (typeof o.label === 'string' ? o.label : String(o.value)).toLowerCase();
    for (let i = 1; i <= options.length; i++) {
      const index = (start + i) % options.length;
      if (!options[index].disabled && labelText(options[index]).startsWith(typed.current.text)) return index;
    }
    return -1;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openList();
        return;
      }
      if (e.key.length === 1 && /\S/.test(e.key)) {
        const index = typeahead(e.key);
        if (index >= 0 && options[index].value !== value) onChange(options[index].value);
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((a) => step(a, 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((a) => step(a, -1));
        break;
      case 'Home':
        e.preventDefault();
        setActive(step(-1, 1));
        break;
      case 'End':
        e.preventDefault();
        setActive(step(options.length, -1));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        pick(active);
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const index = typeahead(e.key);
          if (index >= 0) setActive(index);
        }
    }
  };

  const noFocus = keepFocus ? (e: React.MouseEvent) => e.preventDefault() : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        tabIndex={keepFocus ? -1 : undefined}
        onMouseDown={noFocus}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        className={cn(
          'inline-flex items-center justify-between gap-1.5 text-left cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
      >
        <span className="min-w-0 truncate">{selected?.triggerLabel ?? selected?.label ?? ''}</span>
        <ChevronDown className={cn('w-3.5 h-3.5 shrink-0 opacity-60 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open &&
        createPortal(
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            onMouseDown={noFocus}
            style={pos}
            className={cn(
              'fixed z-[80] overflow-y-auto overscroll-contain py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-elevated text-neutral-800 dark:text-neutral-200 text-xs shadow-xl animate-in fade-in zoom-in-95 duration-100',
              listClassName
            )}
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex;
              const heading = option.group && option.group !== options[index - 1]?.group ? option.group : null;
              return (
                <React.Fragment key={String(option.value)}>
                  {heading && (
                    <li
                      role="presentation"
                      className="px-3 pt-2 pb-1 text-[0.625rem] font-semibold uppercase tracking-wider text-neutral-400 select-none"
                    >
                      {heading}
                    </li>
                  )}
                  <li
                    id={`${listId}-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    title={option.title}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => pick(index)}
                    className={cn(
                      'flex items-center gap-2 px-3 py-1.5 cursor-pointer select-none whitespace-nowrap',
                      index === active && 'bg-neutral-100 dark:bg-hover',
                      isSelected && 'text-accent-fg font-medium',
                      option.disabled && 'opacity-40 cursor-not-allowed'
                    )}
                  >
                    <span className="w-3.5 shrink-0">{isSelected && <Check className="w-3.5 h-3.5" />}</span>
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  </li>
                </React.Fragment>
              );
            })}
          </ul>,
          document.body
        )}
    </>
  );
}
