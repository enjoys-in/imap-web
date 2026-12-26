'use client';

import React from 'react';
import { useToastStore, ToastItem } from '@/stores/useToastStore';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

function getToastIcon(type?: string) {
  switch (type) {
    case 'success':
      return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />;
    case 'error':
      return <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />;
    case 'warning':
      return <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />;
    default:
      return <Info className="w-4 h-4 text-accent-fg shrink-0" />;
  }
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 md:bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast: ToastItem) => (
        <div
          key={toast.id}
          onClick={() => {
            if (toast.onClick) {
              toast.onClick();
              removeToast(toast.id);
            }
          }}
          className={cn(
            'pointer-events-auto p-3.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-2xl flex items-start gap-3 transition-all duration-200 animate-in slide-in-from-bottom-2',
            toast.onClick && 'cursor-pointer hover:border-accent/60'
          )}
        >
          {getToastIcon(toast.type)}

          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              {toast.title}
            </h4>
            {toast.description && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-2">
                {toast.description}
              </p>
            )}

            {toast.actions && toast.actions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-1.5 border-t border-neutral-100 dark:border-neutral-700/60">
                {toast.actions.map((act, i) => (
                  <button
                    key={i}
                    onClick={(e) => {
                      e.stopPropagation();
                      act.onClick();
                      removeToast(toast.id);
                    }}
                    className={cn(
                      'px-2.5 py-1 rounded text-[0.6875rem] font-semibold transition-all cursor-pointer shadow-xs',
                      act.variant === 'primary'
                        ? 'bg-accent hover:bg-accent-hover text-white'
                        : act.variant === 'danger'
                        ? 'bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/40 dark:hover:bg-red-900/60 dark:text-red-400 border border-red-200 dark:border-red-900/60'
                        : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-600'
                    )}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              removeToast(toast.id);
            }}
            className="p-0.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer shrink-0"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
