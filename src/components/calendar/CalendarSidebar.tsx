'use client';

import React from 'react';
import {
  Home,
  Calendar,
  CheckSquare,
  Users,
  FileText,
  Workflow,
  BarChart2,
  Settings,
  Megaphone,
  Plus,
  Search,
  Command,
  Share2,
  CalendarClock,
  Mail,
  AlertTriangle,
  RefreshCw,
} from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import { useTeamAvailabilityStore } from '@/stores/useTeamAvailabilityStore';
import { useRightAppsStore } from '@/stores/useRightAppsStore';

export interface ProjectItem {
  id: string;
  name: string;
  color: string;
  icon: string;
  hasByoSmtp?: boolean;
  byoSmtpFrom?: string;
  canSendInvitations?: boolean;
}

interface CalendarSidebarProps {
  open: boolean;
  activeEssential: string;
  onSelectEssential: (id: string) => void;
  selectedProject: string;
  onSelectProject: (name: string) => void;
  projects: ProjectItem[];
  onAddProject: () => void;
  onOpenSettings: () => void;
  onOpenReleaseNotes: () => void;
  onShareAvailability?: () => void;
  onConfigureSmtp?: (calendarId: string) => void;
  onSyncCalendar?: (calendarId: string) => void;
  syncingCalendarId?: string | null;
}

const ESSENTIALS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'automations', label: 'Automations', icon: Workflow },
  { id: 'reports', label: 'Reports', icon: BarChart2 },
];

export function CalendarSidebar({
  open,
  activeEssential,
  onSelectEssential,
  selectedProject,
  onSelectProject,
  projects,
  onAddProject,
  onOpenSettings,
  onOpenReleaseNotes,
  onShareAvailability,
  onConfigureSmtp,
  onSyncCalendar,
  syncingCalendarId = null,
}: CalendarSidebarProps) {
  const sharedWithMe = useTeamAvailabilityStore((s) => s.sharedWithMe);
  const sharedCalendars = useTeamAvailabilityStore((s) => s.sharedCalendars);
  const teammateStatus = useTeamAvailabilityStore((s) => s.teammateStatus);
  const todos = useRightAppsStore((s) => s.todos);
  const toggleTodo = useRightAppsStore((s) => s.toggleTodo);
  const dueTodos = React.useMemo(
    () => todos.filter((t) => Boolean(t.dueDate) && !t.completed).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')),
    [todos]
  );

  const teamMembers = React.useMemo(() => {
    const list: Array<{
      key: string;
      email: string;
      name?: string;
      allowed: boolean;
      busy: boolean;
      busyStatus?: 'confirmed' | 'tentative';
      until?: string;
      nextBusyAt?: string;
    }> = [];

    const seen = new Set<string>();

    for (const m of sharedWithMe) {
      const email = m.email.toLowerCase();
      seen.add(email);
      const stat = teammateStatus[email];
      list.push({
        key: `share-${m.user_id}`,
        email: m.email,
        name: m.name || stat?.name || m.email.split('@')[0],
        allowed: stat?.allowed ?? true,
        busy: stat?.busy ?? false,
        busyStatus: stat?.busyStatus,
        until: stat?.until,
        nextBusyAt: stat?.nextBusyAt,
      });
    }

    for (const [email, stat] of Object.entries(teammateStatus)) {
      if (!seen.has(email)) {
        seen.add(email);
        list.push({
          key: `status-${email}`,
          email: stat.email,
          name: stat.name || stat.email.split('@')[0],
          allowed: stat.allowed ?? true,
          busy: stat.busy,
          busyStatus: stat.busyStatus,
          until: stat.until,
          nextBusyAt: stat.nextBusyAt,
        });
      }
    }

    return list;
  }, [sharedWithMe, teammateStatus]);

  return (
    <aside
      className={cn(
        'border-neutral-200 dark:border-neutral-800 bg-surface dark:bg-surface flex flex-col justify-between shrink-0 overflow-hidden transition-all duration-300 ease-in-out',
        open
          ? 'w-56 border-r opacity-100'
          : 'w-0 border-r-0 opacity-0 pointer-events-none'
      )}
    >
      <div
        className={cn(
          'w-56 h-full flex flex-col justify-between shrink-0 min-w-[224px] py-3 overflow-y-auto transition-transform duration-300 ease-in-out',
          open ? 'translate-x-0' : '-translate-x-4'
        )}
      >
        <div className="px-3 space-y-4">
          {/* Quick Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search"
              className="w-full h-8 pl-8 pr-7 text-xs bg-white dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-lg text-neutral-800 dark:text-neutral-200 placeholder-neutral-400 focus:outline-hidden focus:ring-1 focus:ring-accent/40"
            />
            <span className="absolute right-2 top-2 text-[0.625rem] text-neutral-400 flex items-center">
              <Command className="w-2.5 h-2.5 mr-0.5" />F
            </span>
          </div>

          {/* Essentials Section */}
          <div>
            <span className="text-[0.6875rem] font-semibold text-neutral-400 dark:text-neutral-500 px-2 uppercase tracking-wider block mb-1">
              Essentials
            </span>
            <nav className="space-y-0.5">
              {ESSENTIALS.map((item) => {
                const Icon = item.icon;
                const isActive = activeEssential === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectEssential(item.id)}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-2.5 h-8 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer',
                      isActive
                        ? 'bg-accent/10 dark:bg-accent/20 text-accent-fg dark:text-accent-fg font-semibold shadow-2xs'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-200/50 dark:hover:bg-hover'
                    )}
                  >
                    <Icon className={cn('w-4 h-4', isActive ? 'text-accent-fg dark:text-accent-fg' : 'text-neutral-400')} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Calendars Section */}
          <div>
            <div className="flex items-center justify-between px-2 mb-1">
              <span className="text-[0.6875rem] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                Calendars
              </span>
              <button
                onClick={onAddProject}
                title="Add new calendar"
                className="w-4 h-4 rounded flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-hover transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <nav className="space-y-0.5">
              {projects.map((proj) => {
                const isSelected = selectedProject === proj.name;
                const isSyncing = syncingCalendarId === proj.id;
                return (
                  <div
                    key={proj.id}
                    onClick={() => onSelectProject(proj.name)}
                    className={cn(
                      'group w-full flex items-center justify-between px-2.5 h-8 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer',
                      isSelected
                        ? 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-semibold'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-200/40 dark:hover:bg-hover'
                    )}
                  >
                    <div className="flex items-center gap-2 truncate min-w-0">
                      <span
                        style={{ backgroundColor: proj.color }}
                        className="w-4 h-4 rounded text-white flex items-center justify-center text-[0.625rem] font-bold shrink-0"
                      >
                        {proj.icon}
                      </span>
                      <span className="truncate">{proj.name}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 ml-1">
                      {onSyncCalendar && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSyncCalendar(proj.id);
                          }}
                          disabled={syncingCalendarId !== null}
                          title={isSyncing ? 'Syncing…' : 'Sync calendar'}
                          aria-label={isSyncing ? `Syncing ${proj.name}` : `Sync ${proj.name}`}
                          className={cn(
                            'p-0.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded hover:bg-neutral-300/50 dark:hover:bg-neutral-700 transition-opacity cursor-pointer disabled:cursor-default',
                            isSyncing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                          )}
                        >
                          <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin text-accent-fg')} />
                        </button>
                      )}
                      {proj.hasByoSmtp ? (
                        <span
                          title={`BYO SMTP configured (${proj.byoSmtpFrom || 'Active'})`}
                          className="text-emerald-500 hover:text-emerald-600 p-0.5"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <span
                          title="Missing SMTP: Outgoing invitations are disabled"
                          className="text-amber-500 hover:text-amber-600 p-0.5"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {onConfigureSmtp && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onConfigureSmtp(proj.id);
                          }}
                          title="Configure SMTP settings"
                          className="opacity-0 group-hover:opacity-100 p-0.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded hover:bg-neutral-300/50 dark:hover:bg-neutral-700 transition-opacity"
                        >
                          <Settings className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Shared with Me Calendars */}
          {sharedCalendars.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-2 mb-1">
                <span className="text-[0.6875rem] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                  <Share2 className="w-3 h-3 text-cyan-500" />
                  <span>Shared with me</span>
                </span>
              </div>
              <nav className="space-y-0.5">
                {sharedCalendars.map((cal) => (
                  <div
                    key={cal.id}
                    className="w-full flex items-center justify-between px-2.5 h-8 rounded-lg text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/40 dark:hover:bg-hover transition-colors"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span
                        style={{ backgroundColor: cal.color }}
                        className="w-3 h-3 rounded-full shrink-0"
                      />
                      <span className="truncate font-medium">{cal.name}</span>
                    </div>
                    <span className="text-[0.625rem] text-neutral-400 shrink-0">read</span>
                  </div>
                ))}
              </nav>
            </div>
          )}

          {/* Team Availability (Free / Busy) Live Status */}
          <div>
            <div className="flex items-center justify-between px-2 mb-1">
              <span className="text-[0.6875rem] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                <CalendarClock className="w-3 h-3 text-accent-fg" />
                <span>Team Availability</span>
              </span>
              {onShareAvailability && (
                <button
                  onClick={onShareAvailability}
                  title="Share availability"
                  className="w-4 h-4 rounded flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-hover transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              )}
            </div>

            <nav className="space-y-0.5">
              {teamMembers.length === 0 ? (
                <p className="text-[0.6875rem] text-neutral-400 px-2 py-1 italic">
                  No teammate shares yet.
                </p>
              ) : (
                teamMembers.map((member) => {
                  const isNotAllowed = member.allowed === false;
                  const isBusy = Boolean(member.busy);
                  const isTentative = member.busyStatus === 'tentative';
                  const statusColor = isNotAllowed
                    ? 'bg-neutral-400'
                    : isBusy
                    ? isTentative
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                    : 'bg-emerald-500';

                  const formatIsoTime = (iso?: string) => {
                    if (!iso) return '';
                    try {
                      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    } catch {
                      return '';
                    }
                  };

                  const tooltipText = isNotAllowed
                    ? 'No access'
                    : isBusy
                    ? member.until
                      ? `Busy until ${formatIsoTime(member.until)}`
                      : 'Busy'
                    : member.nextBusyAt
                    ? `Free until ${formatIsoTime(member.nextBusyAt)}`
                    : 'Free';

                  const statusLabel = isNotAllowed
                    ? 'No access'
                    : isBusy
                    ? isTentative
                      ? 'tentative'
                      : 'busy'
                    : 'free';

                  return (
                    <div
                      key={member.key}
                      title={`${member.email} • ${tooltipText}`}
                      className="w-full flex items-center justify-between px-2.5 h-8 rounded-lg text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/40 dark:hover:bg-hover transition-colors"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className={cn('w-2 h-2 rounded-full shrink-0', statusColor)} />
                        <span className="truncate font-medium">
                          {member.name || member.email.split('@')[0]}
                        </span>
                      </div>
                      <span className="text-[0.625rem] text-neutral-400 shrink-0 capitalize">
                        {statusLabel}
                      </span>
                    </div>
                  );
                })
              )}
            </nav>
          </div>
        </div>

        {/* Support Section */}
        {dueTodos.length > 0 && (
          <div className="px-3 pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-1">
            <span className="text-[0.6875rem] font-semibold text-neutral-400 dark:text-neutral-500 px-2 uppercase tracking-wider flex items-center gap-1 mb-1">
              <CheckSquare className="w-3 h-3 text-emerald-500" />
              <span>Due Tasks ({dueTodos.length})</span>
            </span>
            {dueTodos.slice(0, 5).map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTodo(task.id)}
                className="w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-[0.6875rem] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-hover cursor-pointer text-left"
              >
                <span className="truncate">{task.title}</span>
                <span className="text-[0.625rem] text-emerald-600 dark:text-emerald-400 shrink-0 font-mono">{task.dueDate?.slice(5)}</span>
              </button>
            ))}
          </div>
        )}

        <div className="px-3 pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-0.5">
          <span className="text-[0.6875rem] font-semibold text-neutral-400 dark:text-neutral-500 px-2 uppercase tracking-wider block mb-1">
            Support
          </span>
          <button
            onClick={onOpenSettings}
            className="w-full flex items-center gap-2.5 px-2.5 h-8 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-200/50 dark:hover:bg-hover transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-neutral-400" />
            <span>Settings</span>
          </button>
          <button
            onClick={onOpenReleaseNotes}
            className="w-full flex items-center gap-2.5 px-2.5 h-8 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-200/50 dark:hover:bg-hover transition-colors cursor-pointer"
          >
            <Megaphone className="w-4 h-4 text-neutral-400" />
            <span>Release Notes</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
