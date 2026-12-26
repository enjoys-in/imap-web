'use client';

import React, { useState } from 'react';
import { X, Clock, CloudOff, Send, Trash2, Calendar } from '@/components/ui/icons';
import { useOutboxStore } from '@/stores/useOutboxStore';
import { dispatchQueuedMail } from '@/hooks/useQueueDispatcher';
import { format } from 'date-fns';

export function MailQueuesModal() {
  const isOpen = useOutboxStore((s) => s.isModalOpen);
  const activeTab = useOutboxStore((s) => s.activeTab);
  const items = useOutboxStore((s) => s.items);
  const openModal = useOutboxStore((s) => s.openModal);
  const closeModal = useOutboxStore((s) => s.closeModal);
  const rescheduleMail = useOutboxStore((s) => s.rescheduleMail);
  const removeItem = useOutboxStore((s) => s.removeItem);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTime, setNewTime] = useState('');

  if (!isOpen) return null;

  const list = items.filter((i) => i.status === activeTab);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 text-xs">
      <div className="w-full max-w-lg bg-white dark:bg-[#202020] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openModal('scheduled')}
              className={`px-3 py-1 rounded-md font-semibold flex items-center gap-1.5 cursor-pointer ${activeTab === 'scheduled' ? 'bg-[#0078d4] text-white' : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Scheduled ({items.filter((i) => i.status === 'scheduled').length})</span>
            </button>
            <button
              type="button"
              onClick={() => openModal('outbox')}
              className={`px-3 py-1 rounded-md font-semibold flex items-center gap-1.5 cursor-pointer ${activeTab === 'outbox' ? 'bg-[#0078d4] text-white' : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}
            >
              <CloudOff className="w-3.5 h-3.5" />
              <span>Offline Outbox ({items.filter((i) => i.status === 'outbox').length})</span>
            </button>
          </div>
          <button type="button" onClick={closeModal} className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-2">
          {list.length === 0 ? (
            <p className="py-8 text-center text-neutral-400">
              {activeTab === 'scheduled' ? 'No scheduled emails queued.' : 'Outbox is empty — all messages delivered.'}
            </p>
          ) : (
            list.map((item) => (
              <div key={item.id} className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#1a1a1a] space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-neutral-900 dark:text-white truncate">{item.subject || '(No subject)'}</div>
                    <div className="text-[11px] text-neutral-500 truncate">To: {item.to}</div>
                    {item.scheduledFor && (
                      <div className="text-[10px] text-blue-500 mt-0.5">
                        Scheduled: {format(new Date(item.scheduledFor), 'EEE, MMM d h:mm a')}
                      </div>
                    )}
                    {item.lastError && <div className="text-[10px] text-red-500 mt-0.5">Error: {item.lastError}</div>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => void dispatchQueuedMail(item)} title="Send now" className="px-2 py-1 rounded bg-[#0078d4] text-white flex items-center gap-1 cursor-pointer">
                      <Send className="w-3 h-3" /><span>Send</span>
                    </button>
                    {activeTab === 'scheduled' && (
                      <button type="button" onClick={() => { setEditingId(item.id); setNewTime(item.scheduledFor?.slice(0, 16) || ''); }} title="Reschedule" className="p-1.5 rounded border border-neutral-300 dark:border-neutral-700 cursor-pointer">
                        <Calendar className="w-3 h-3" />
                      </button>
                    )}
                    <button type="button" onClick={() => removeItem(item.id)} title="Cancel / Delete" className="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {editingId === item.id && (
                  <div className="flex items-center gap-2 pt-1 border-t border-neutral-200 dark:border-neutral-800">
                    <input type="datetime-local" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="h-7 px-2 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#252525] text-[11px] flex-1" />
                    <button
                      type="button"
                      onClick={() => {
                        if (newTime) rescheduleMail(item.id, new Date(newTime).toISOString());
                        setEditingId(null);
                      }}
                      className="px-2.5 h-7 rounded bg-[#0078d4] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
