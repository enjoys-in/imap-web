'use client';

import React, { useState } from 'react';
import {
  X, ExternalLink, Calendar, RotateCcw, ChevronDown, AlarmClock,
  Tag, Lock, Printer, Save, Grid,
} from '@/components/ui/icons';
import { CalendarColor } from '../types';
import {
  BUSY_OPTIONS, REMINDER_OPTIONS, CATEGORY_COLORS, SENSITIVITY_OPTIONS,
} from './scheduleConstants';
import { cn } from '@/lib/utils';

interface ScheduleTopBarProps {
  isEdit: boolean;
  onClose: () => void;
  isSeries: boolean;
  setIsSeries: (val: boolean) => void;
  busyStatus: string;
  setBusyStatus: (val: string) => void;
  reminder: string;
  setReminder: (val: string) => void;
  categoryColor: CalendarColor;
  setCategoryColor: (val: CalendarColor) => void;
  sensitivity: string;
  setSensitivity: (val: string) => void;
  onSave: () => void;
  isMaximized?: boolean;
  onToggleMaximize?: () => void;
}

export function ScheduleTopBar({
  isEdit, onClose, isSeries, setIsSeries,
  busyStatus, setBusyStatus, reminder, setReminder,
  categoryColor, setCategoryColor, sensitivity, setSensitivity, onSave,
  isMaximized, onToggleMaximize,
}: ScheduleTopBarProps) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const toggle = (m: string) => setActiveMenu((prev) => (prev === m ? null : m));

  return (
    <>
      {activeMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setActiveMenu(null)}
        />
      )}

      <div className="h-9 px-3.5 bg-surface border-b border-line flex items-center justify-between shrink-0">
        <div className="text-xs font-normal text-fg-secondary">{isEdit ? 'Edit event' : 'New event'}</div>
        <div className="flex items-center gap-1 text-neutral-400">
          {onToggleMaximize && (
            <button type="button" onClick={onToggleMaximize} className="w-6 h-6 rounded flex items-center justify-center hover:bg-hover hover:text-fg cursor-pointer" title={isMaximized ? "Restore" : "Open in new window"}>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
          <button type="button" onClick={onClose} className="w-6 h-6 rounded flex items-center justify-center hover:bg-hover hover:text-fg cursor-pointer" title="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="h-11 px-3 bg-canvas border-b border-line flex items-center justify-between gap-2 shrink-0 overflow-visible relative z-50 text-xs">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsSeries(false)}
            className={cn('px-2.5 py-1 rounded flex items-center gap-1.5 font-medium transition-colors cursor-pointer',
              !isSeries ? 'border border-line-strong bg-elevated text-fg shadow-xs' : 'text-neutral-400 hover:text-fg hover:bg-hover')}
          >
            <Calendar className="w-3.5 h-3.5" /><span>Event</span>
          </button>
          <button
            type="button"
            onClick={() => setIsSeries(true)}
            className={cn('px-2.5 py-1 rounded flex items-center gap-1.5 font-medium transition-colors cursor-pointer',
              isSeries ? 'border border-line-strong bg-elevated text-fg shadow-xs' : 'text-fg-secondary hover:text-fg hover:bg-hover')}
          >
            <RotateCcw className="w-3.5 h-3.5" /><span>Series</span>
          </button>

          <div className="h-4 w-px bg-hover mx-0.5" />

          {/* Busy Dropdown */}
          <div className="relative">
            <button type="button" onClick={() => toggle('busy')} className="px-2 py-1 rounded flex items-center gap-1 text-fg-secondary hover:text-fg hover:bg-hover cursor-pointer">
              <Grid className="w-3.5 h-3.5 text-neutral-400" /><span>{busyStatus}</span><ChevronDown className="w-3 h-3 text-neutral-400" />
            </button>
            {activeMenu === 'busy' && (
              <div className="absolute left-0 top-full mt-1 w-44 bg-elevated border border-line-strong rounded-md shadow-2xl py-1 z-50">
                {BUSY_OPTIONS.map((opt) => (
                  <button key={opt.id} type="button" onClick={() => { setBusyStatus(opt.label); setActiveMenu(null); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-hover text-xs text-fg-secondary flex items-center justify-between cursor-pointer">
                    <span>{opt.label}</span>{busyStatus === opt.label && <span className="text-accent-fg">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Reminder Dropdown */}
          <div className="relative">
            <button type="button" onClick={() => toggle('reminder')} className="p-1.5 rounded flex items-center gap-1 text-fg-secondary hover:text-fg hover:bg-hover cursor-pointer" title="Reminder">
              <AlarmClock className="w-3.5 h-3.5 text-neutral-400" /><ChevronDown className="w-3 h-3 text-neutral-400" />
            </button>
            {activeMenu === 'reminder' && (
              <div className="absolute left-0 top-full mt-1 w-48 bg-elevated border border-line-strong rounded-md shadow-2xl py-1 z-50">
                {REMINDER_OPTIONS.map((opt) => (
                  <button key={opt.id} type="button" onClick={() => { setReminder(opt.id); setActiveMenu(null); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-hover text-xs text-fg-secondary flex items-center justify-between cursor-pointer">
                    <span>{opt.label}</span>{reminder === opt.id && <span className="text-accent-fg">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Category Dropdown */}
          <div className="relative">
            <button type="button" onClick={() => toggle('category')} className="p-1.5 rounded flex items-center gap-1 text-fg-secondary hover:text-fg hover:bg-hover cursor-pointer" title="Category">
              <Tag className="w-3.5 h-3.5 text-neutral-400" /><ChevronDown className="w-3 h-3 text-neutral-400" />
            </button>
            {activeMenu === 'category' && (
              <div className="absolute left-0 top-full mt-1 w-48 bg-elevated border border-line-strong rounded-md shadow-2xl py-1 z-50">
                {CATEGORY_COLORS.map((opt) => (
                  <button key={opt.id} type="button" onClick={() => { setCategoryColor(opt.id); setActiveMenu(null); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-hover text-xs text-fg-secondary flex items-center gap-2 cursor-pointer">
                    <span className="w-3 h-3 rounded-xs shrink-0" style={{ backgroundColor: opt.bg }} />
                    <span className="flex-1">{opt.label}</span>{categoryColor === opt.id && <span className="text-accent-fg">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sensitivity Dropdown */}
          <div className="relative">
            <button type="button" onClick={() => toggle('sensitivity')} className="p-1.5 rounded flex items-center gap-1 text-fg-secondary hover:text-fg hover:bg-hover cursor-pointer" title="Sensitivity">
              <Lock className="w-3.5 h-3.5 text-neutral-400" /><ChevronDown className="w-3 h-3 text-neutral-400" />
            </button>
            {activeMenu === 'sensitivity' && (
              <div className="absolute left-0 top-full mt-1 w-44 bg-elevated border border-line-strong rounded-md shadow-2xl py-1 z-50">
                {SENSITIVITY_OPTIONS.map((opt) => (
                  <button key={opt.id} type="button" onClick={() => { setSensitivity(opt.label); setActiveMenu(null); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-hover text-xs text-fg-secondary flex items-center justify-between cursor-pointer">
                    <span>{opt.label}</span>{sensitivity === opt.label && <span className="text-accent-fg">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-hover mx-0.5" />
          <button type="button" onClick={() => window.print()} className="p-1.5 rounded text-fg-secondary hover:text-fg hover:bg-hover cursor-pointer" title="Print">
            <Printer className="w-3.5 h-3.5 text-neutral-400" />
          </button>
        </div>

        <button
          type="button"
          onClick={onSave}
          className="h-7 px-3.5 bg-accent hover:bg-accent-hover text-white font-medium text-xs rounded flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" /><span>Save</span>
        </button>
      </div>
    </>
  );
}
