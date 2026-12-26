'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

export interface ContextMenuItem {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  onClick?: () => void;
  destructive?: boolean;
  disabled?: boolean;
  divider?: boolean;
  heading?: boolean;
  children?: ContextMenuItem[];
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

interface Anchor {
  left: number;
  right: number;
  top: number;
}

interface MenuPanelProps {
  anchor: Anchor;
  items: ContextMenuItem[];
  level: number;
  autoFocus: boolean;
  onClose: () => void;
  onBack?: () => void;
}

const MARGIN = 8;
const PANEL_SELECTOR = '[data-context-menu]';

const hasChildren = (item: ContextMenuItem): boolean => Boolean(item.children?.length);
const isInert = (item: ContextMenuItem): boolean => Boolean(item.divider || item.heading);
const isDisabled = (item: ContextMenuItem): boolean => Boolean(item.disabled || (item.children && !hasChildren(item)));

function placePanel(anchor: Anchor, panel: HTMLElement, level: number): { left: number; top: number } {
  const { offsetWidth: width, offsetHeight: height } = panel;
  const fitsRight = anchor.right + width + MARGIN <= window.innerWidth;
  const flipped = level === 0 ? window.innerWidth - width - MARGIN : anchor.left - width;
  return {
    left: Math.max(MARGIN, fitsRight ? anchor.right : flipped),
    top: Math.max(MARGIN, Math.min(anchor.top, window.innerHeight - height - MARGIN)),
  };
}

function MenuPanel({ anchor, items, level, autoFocus, onClose, onBack }: MenuPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const [submenu, setSubmenu] = useState<{ index: number; anchor: Anchor; focus: boolean } | null>(null);

  useLayoutEffect(() => {
    if (panelRef.current) setPosition(placePanel(anchor, panelRef.current, level));
  }, [anchor, level, items.length]);

  const buttons = useCallback(
    () => Array.from(panelRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []),
    []
  );

  useEffect(() => {
    if (!position || !autoFocus) return;
    if (level === 0) panelRef.current?.focus();
    else buttons()[0]?.focus();
  }, [position, autoFocus, level, buttons]);

  const openSubmenu = (index: number, target: HTMLElement, focus: boolean) => {
    const rect = target.getBoundingClientRect();
    setSubmenu({ index, focus, anchor: { left: rect.left, right: rect.right, top: rect.top - 5 } });
  };

  const activate = (item: ContextMenuItem, index: number, target: HTMLElement, viaKeyboard: boolean) => {
    if (hasChildren(item)) {
      openSubmenu(index, target, viaKeyboard);
      return;
    }
    onClose();
    item.onClick?.();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const list = buttons();
    const current = list.indexOf(document.activeElement as HTMLButtonElement);
    const focusAt = (index: number) => list[(index + list.length) % list.length]?.focus();
    switch (event.key) {
      case 'ArrowDown':
        focusAt(current + 1);
        break;
      case 'ArrowUp':
        focusAt(current < 0 ? list.length - 1 : current - 1);
        break;
      case 'Home':
        focusAt(0);
        break;
      case 'End':
        focusAt(list.length - 1);
        break;
      case 'ArrowRight': {
        const button = list[current];
        const index = Number(button?.dataset.index);
        if (button && items[index] && hasChildren(items[index])) openSubmenu(index, button, true);
        break;
      }
      case 'ArrowLeft':
        onBack?.();
        break;
      case 'Tab':
        onClose();
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const closeSubmenu = () => {
    const index = submenu?.index;
    setSubmenu(null);
    panelRef.current?.querySelector<HTMLButtonElement>(`button[data-index="${index}"]`)?.focus();
  };

  return (
    <>
      <div
        ref={panelRef}
        role="menu"
        tabIndex={-1}
        data-context-menu={level}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={handleKeyDown}
        onScroll={() => setSubmenu(null)}
        style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? 'visible' : 'hidden', zIndex: 9999 + level }}
        className="animate-in fade-in slide-in-from-top-1 fixed min-w-52 max-w-72 max-h-[calc(100vh-16px)] overflow-y-auto bg-white dark:bg-elevated border border-neutral-200 dark:border-line-strong rounded-lg shadow-2xl py-1 text-xs select-none text-neutral-800 dark:text-neutral-100 ring-1 ring-black/5 dark:ring-white/10 outline-none"
      >
        {items.map((item, index) => {
          if (item.divider) {
            return <div key={index} role="separator" className="my-1 border-t border-neutral-200 dark:border-line-strong" />;
          }
          if (item.heading) {
            return (
              <div key={index} className="px-3 py-1 text-[0.6875rem] font-semibold text-neutral-500 dark:text-neutral-400 truncate">
                {item.label}
              </div>
            );
          }
          const Icon = item.icon;
          const isOpen = submenu?.index === index;
          return (
            <button
              key={index}
              type="button"
              role="menuitem"
              data-index={index}
              aria-haspopup={hasChildren(item) ? 'menu' : undefined}
              aria-expanded={hasChildren(item) ? isOpen : undefined}
              disabled={isDisabled(item)}
              title={item.label}
              onMouseEnter={(event) => {
                if (hasChildren(item)) openSubmenu(index, event.currentTarget, false);
                else setSubmenu(null);
              }}
              onClick={(event) => activate(item, index, event.currentTarget, event.detail === 0)}
              className={cn(
                'w-full flex items-center justify-between px-3 py-1.5 text-left transition-colors cursor-pointer outline-none disabled:opacity-40 disabled:cursor-not-allowed',
                isOpen && 'bg-neutral-100 dark:bg-hover',
                item.destructive
                  ? 'text-red-600 hover:bg-red-50 focus:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40 dark:focus:bg-red-950/40'
                  : 'text-neutral-700 hover:bg-neutral-100 focus:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-hover dark:focus:bg-hover'
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {Icon && (
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0',
                      item.destructive ? 'text-red-600 dark:text-red-300' : item.iconColor || 'text-neutral-500 dark:text-neutral-400'
                    )}
                  />
                )}
                <span className="truncate">{item.label}</span>
              </span>
              {item.children && <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0 ml-1.5" />}
            </button>
          );
        })}
      </div>

      {submenu && items[submenu.index]?.children && (
        <MenuPanel
          key={submenu.index}
          anchor={submenu.anchor}
          items={items[submenu.index].children ?? []}
          level={level + 1}
          autoFocus={submenu.focus}
          onClose={onClose}
          onBack={closeSubmenu}
        />
      )}
    </>
  );
}

function withoutLooseDividers(items: ContextMenuItem[]): ContextMenuItem[] {
  return items.filter((item, index) => {
    if (!item.divider) return true;
    const previous = items.slice(0, index).some((other) => !isInert(other));
    const next = items[index + 1];
    return previous && Boolean(next) && !next.divider;
  });
}

export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const [anchor, setAnchor] = useState<Anchor>({ left: x, right: x, top: y });
  if (anchor.left !== x || anchor.top !== y) setAnchor({ left: x, right: x, top: y });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const isInside = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest(PANEL_SELECTOR));
    const closeOutside = (event: Event) => {
      if (!isInside(event.target)) onClose();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
      previous?.focus?.();
    };
    document.addEventListener('pointerdown', closeOutside, true);
    document.addEventListener('scroll', closeOutside, true);
    document.addEventListener('keydown', closeOnEscape, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('blur', onClose);
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true);
      document.removeEventListener('scroll', closeOutside, true);
      document.removeEventListener('keydown', closeOnEscape, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('blur', onClose);
    };
  }, [onClose]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <MenuPanel key={`${x}:${y}`} anchor={anchor} items={withoutLooseDividers(items)} level={0} autoFocus onClose={onClose} />,
    document.body
  );
}
