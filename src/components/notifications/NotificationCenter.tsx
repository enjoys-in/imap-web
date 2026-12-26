'use client';

import React, { useState } from 'react';
import { Bell, Mail, Calendar, Check, BellRing, X } from '@/components/ui/icons';
import { MeetingReminderItem } from '@/components/notifications/MeetingReminderItem';
import { useCalendarNotifications } from '@/hooks/useCalendarNotifications';
import { useCalendarNotificationStore } from '@/stores/useCalendarNotificationStore';
import { requestWebPushPermission } from '@/lib/notificationDispatcher';
import { useToastStore } from '@/stores/useToastStore';
import { useNotificationCenterStore } from '@/stores/useNotificationCenterStore';

export function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const notifications = useNotificationCenterStore((s) => s.notifications);
  const markAllRead = useNotificationCenterStore((s) => s.markAllRead);
  const clearAll = useNotificationCenterStore((s) => s.clearAll);
  const dismissNotification = useNotificationCenterStore((s) => s.dismissNotification);
  const reminders = useCalendarNotificationStore((s) => s.reminders);
  const markRemindersRead = useCalendarNotificationStore((s) => s.markAllRead);
  const dismissAllReminders = useCalendarNotificationStore((s) => s.dismissAll);
  const addToast = useToastStore((s) => s.addToast);

  useCalendarNotifications();

  const total = reminders.length + notifications.length;
  const unreadCount = [...reminders, ...notifications].filter((n) => !n.isRead).length;

  const handleMarkAllRead = () => {
    markRemindersRead();
    markAllRead();
  };

  const handleClearAll = () => {
    dismissAllReminders();
    clearAll();
  };

  const handleEnablePush = async () => {
    const granted = await requestWebPushPermission();
    if (granted) {
      addToast({
        title: 'Desktop Push Enabled',
        description: 'You will now receive notifications for new emails and calendar alerts.',
        type: 'success',
      });
    } else {
      addToast({
        title: 'Push Notifications Disabled',
        description: 'Permission was dismissed or blocked in browser settings.',
        type: 'warning',
      });
    }
  };

  return (
    <div className="relative">
      <button
        suppressHydrationWarning
        onClick={() => setIsOpen((prev) => !prev)}
        className="p-1.5 hover:bg-header-fg/15 rounded text-header-fg transition-colors relative cursor-pointer"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full ring-2 ring-accent" />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 w-80 sm:w-96 bg-white dark:bg-canvas border border-neutral-200 dark:border-line-strong rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="p-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                Notifications ({unreadCount})
              </span>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[0.6875rem] text-accent-fg hover:underline flex items-center gap-1 font-medium cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            <div className="p-2 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/40 flex items-center justify-between">
              <span className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400">
                Web Push Alerts
              </span>
              <button
                onClick={handleEnablePush}
                className="text-[0.6875rem] px-2 py-0.5 bg-accent hover:bg-accent-hover text-white rounded font-medium transition-colors flex items-center gap-1 cursor-pointer"
              >
                <BellRing className="w-3 h-3" />
                <span>Enable</span>
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800">
              {total === 0 && (
                <div className="p-6 text-center text-xs text-neutral-400">
                  No notifications
                </div>
              )}
              {reminders.map((reminder) => (
                <MeetingReminderItem key={reminder.id} reminder={reminder} />
              ))}
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 hover:bg-neutral-50 dark:hover:bg-hover transition-colors flex items-start gap-2.5 ${
                    !item.isRead ? 'bg-accent/10 dark:bg-accent/20' : ''
                  }`}
                >
                  <div className="pt-0.5">
                    {item.type === 'mail' ? (
                      <Mail className="w-4 h-4 text-accent-fg" />
                    ) : item.type === 'calendar' ? (
                      <Calendar className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Bell className="w-4 h-4 text-neutral-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate">
                      {item.title}
                    </p>
                    <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 truncate">
                      {item.detail}
                    </p>
                    <span className="text-[0.625rem] text-neutral-400 mt-0.5 block">
                      {item.time}
                    </span>
                  </div>
                  <button
                    onClick={() => dismissNotification(item.id)}
                    className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-0.5 cursor-pointer"
                    title="Dismiss"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className="p-2 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/50 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-[0.6875rem]">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>{unreadCount > 0 ? `${unreadCount} unread` : 'No new updates'}</span>
              </div>
              {total > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-[0.6875rem] text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer font-medium"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
