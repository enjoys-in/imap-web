'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Calendar, CalendarClock, Check, Clock, Loader2, Plus } from '@/components/ui/icons';
import { useComposeStore } from '@/stores';
import { useToastStore } from '@/stores/useToastStore';
import { useSession } from '@/components/providers/SessionProvider';
import { findFreeSlots, formatSlotsForEmail, type MeetingSlot } from '@/lib/compose/meetingSlots';
import { cn } from '@/lib/utils';

interface LoadedSlots {
  slots: MeetingSlot[];
  checkedCalendar: boolean;
}

/** Proposes free 30-minute slots from your CalDev calendar and inserts the chosen ones. */
export function ComposeSuggestTimesMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [loaded, setLoaded] = useState<LoadedSlots | null>(null);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const menuRef = useRef<HTMLDivElement>(null);
  const updateFields = useComposeStore((s) => s.updateFields);
  const addToast = useToastStore((s) => s.addToast);
  const { account } = useSession();

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [isOpen]);

  const open = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    setLoaded(null);
    void findFreeSlots({ email: account?.email }).then((result) => {
      setLoaded(result);
      setSelected(new Set(result.slots.map((s) => s.id)));
    });
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const insert = () => {
    const chosen = loaded?.slots.filter((s) => selected.has(s.id)) ?? [];
    if (chosen.length === 0) return;
    const body = useComposeStore.getState().body;
    const block = formatSlotsForEmail(chosen);
    updateFields({ body: body ? `${body.trimEnd()}\n\n${block}` : block });
    addToast({ title: 'Times inserted', description: `Added ${chosen.length} free slots.`, type: 'success' });
    setIsOpen(false);
  };

  return (
    <div ref={menuRef} className="relative inline-block">
      <button
        type="button"
        onClick={open}
        title="Suggest meeting times from your calendar"
        className="h-7 px-2.5 rounded bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        <CalendarClock className="w-3.5 h-3.5 text-[#0078d4]" />
        <span className="hidden sm:inline">Suggest Times</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1 w-72 bg-white dark:bg-[#222222] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-2xl p-3 z-50 text-xs text-neutral-800 dark:text-neutral-200 space-y-2.5">
          <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
            <span className="flex items-center gap-1.5 font-bold text-[11px] uppercase tracking-wider">
              <Calendar className="w-3.5 h-3.5 text-[#0078d4]" />
              Free times
            </span>
            <span className="text-[10px] text-neutral-400">30 min · 9–5</span>
          </div>

          {!loaded ? (
            <div className="py-6 flex items-center justify-center gap-2 text-neutral-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Checking your calendar…</span>
            </div>
          ) : (
            <>
              {!loaded.checkedCalendar && (
                <p className="flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  Calendar unavailable — busy times weren&rsquo;t checked.
                </p>
              )}
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {loaded.slots.length === 0 && <p className="text-neutral-500 py-3 text-center">No free slots in the next few days.</p>}
                {loaded.slots.map((slot) => {
                  const on = selected.has(slot.id);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => toggle(slot.id)}
                      className={cn(
                        'w-full p-2 rounded-lg border flex items-center justify-between cursor-pointer transition-colors text-left',
                        on ? 'bg-[#0078d4]/10 border-[#0078d4]/40' : 'bg-neutral-50 dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-700/60 text-neutral-400'
                      )}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-medium">{slot.label}</span>
                      </span>
                      <span className={cn('w-4 h-4 rounded flex items-center justify-center border shrink-0', on ? 'bg-[#0078d4] border-[#0078d4] text-white' : 'border-neutral-300 dark:border-neutral-600')}>
                        {on && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setIsOpen(false)} className="px-2.5 py-1 text-xs text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={insert}
              disabled={!loaded || selected.size === 0}
              className="px-3 py-1 bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Insert times</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
