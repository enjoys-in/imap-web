'use client';

import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Mail, CheckCircle2, AlertCircle, Loader2, X, Trash2, Send } from '@/components/ui/icons';
import type { UserCalendar } from '@/lib/api/handlers/calendar';
import {
  getCalendarSmtp,
  saveCalendarSmtp,
  testCalendarSmtp,
  deleteCalendarSmtp,
  type CalendarSmtpConfig,
} from '@/lib/api/handlers/calendar';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useToastStore } from '@/stores/useToastStore';
import { useSession } from '@/components/providers/SessionProvider';
import { useMailDelivery } from '@/hooks/settings/useMailDelivery';
import { setMailDelivery } from '@/lib/api/handlers/calendarAdmin';
import { shareAccountSmtpWithCalendar } from '@/lib/api/handlers/calendarAccountSmtp';
import {
  canShareAccountSmtp,
  deliveryDescription,
  initialChoice,
  isAccountSmtp,
  isAirSendAvailable,
  type SendingChoice,
} from '@/lib/calendarDelivery';
import { CalendarSendingChooser, type SendingOption } from './CalendarSendingChooser';

interface CalendarSmtpModalProps {
  open: boolean;
  onClose: () => void;
  calendar: UserCalendar | null;
  onSaved?: () => void;
}

export function CalendarSmtpModal({
  open,
  onClose,
  calendar,
  onSaved,
}: CalendarSmtpModalProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Form Fields
  const [host, setHost] = useState('');
  const [port, setPort] = useState(587);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fromEmail, setFromEmail] = useState('');
  const [fromName, setFromName] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const [encryption, setEncryption] = useState<'starttls' | 'ssl' | 'none'>('starttls');

  const [existingConfig, setExistingConfig] = useState<CalendarSmtpConfig | null>(null);
  const [choice, setChoice] = useState<SendingChoice | null>(null);
  const [applying, setApplying] = useState(false);
  const { account } = useSession();
  const { delivery } = useMailDelivery(open && calendar ? calendar.id : '');
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    if (!open || !calendar) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setTestResult(null);
    setChoice(null);

    getCalendarSmtp(calendar.id)
      .then((cfg) => {
        if (cancelled) return;
        setExistingConfig(cfg);
        if (cfg.configured) {
          setHost(cfg.host || '');
          setPort(cfg.port || 587);
          setUsername(cfg.username || '');
          setPassword(''); // Masked
          setFromEmail(cfg.from_email || '');
          setFromName(cfg.from_name || '');
          setReplyTo(cfg.reply_to || '');
          setEncryption(cfg.encryption || 'starttls');
        } else {
          // Defaults
          setHost('');
          setPort(587);
          setUsername('');
          setPassword('');
          setFromEmail(calendar.ownerEmail || '');
          setFromName(calendar.name || '');
          setReplyTo('');
          setEncryption('starttls');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load SMTP settings');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, calendar]);

  if (!open || !calendar) return null;

  const calendarId = calendar.id;
  const airSendAvailable = isAirSendAvailable(delivery);
  const accountShareable = canShareAccountSmtp(account);
  const ownSmtpInUse = delivery?.route === 'smtp';
  const selected = choice ?? initialChoice(delivery, existingConfig, account);
  const options: SendingOption[] = [
    {
      value: 'airsend',
      label: "AirSend's mail server",
      description: airSendAvailable
        ? 'Your mailbox is hosted on AirSend, so invitations go out through AirSend itself. Nothing to set up.'
        : 'Only for mailboxes hosted on AirSend. AirSend could not confirm that this one is.',
      available: airSendAvailable,
      isCurrent: delivery?.route === 'relay',
    },
    {
      value: 'account',
      label: 'Same SMTP server as my mail account',
      description: accountShareable
        ? `Uses ${account.smtpHost} with your mail account's login. The password stays on the server.`
        : 'Your mail account has no working SMTP server to share.',
      available: accountShareable,
      isCurrent: ownSmtpInUse && isAccountSmtp(existingConfig, account),
    },
    {
      value: 'custom',
      label: 'Another SMTP server',
      description: 'Enter the server, login and sender address yourself.',
      available: true,
      isCurrent: ownSmtpInUse && !isAccountSmtp(existingConfig, account),
    },
  ];

  const finish = async (title: string) => {
    await queryClient.invalidateQueries({ queryKey: ['calendarMailDelivery', calendarId] });
    addToast({ title, type: 'success' });
    if (onSaved) onSaved();
    onClose();
  };

  const preferOwnSmtp = async () => {
    if (delivery?.mode === 'relay' || delivery?.mode === 'system') await setMailDelivery(calendarId, 'auto');
  };

  const handleUseAirSend = async () => {
    setApplying(true);
    setError(null);
    try {
      await setMailDelivery(calendarId, 'relay');
      await finish("Invitations now go out through AirSend's mail server");
    } catch (err) {
      setError(err instanceof Error ? err.message : "AirSend's mail server could not be selected.");
    } finally {
      setApplying(false);
    }
  };

  const handleUseAccountSmtp = async () => {
    setApplying(true);
    setError(null);
    try {
      const shared = await shareAccountSmtpWithCalendar(calendarId);
      useCalendarsStore.getState().updateCalendarSmtp(calendarId, true, shared.fromEmail);
      await preferOwnSmtp();
      await finish(`Invitations now go out through ${shared.host}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The SMTP server could not be shared with the calendar.');
    } finally {
      setApplying(false);
    }
  };

  // The saved password is only reused for the same server and account; changing any of these
  // requires entering the password again (the calendar server refuses otherwise).
  const serverChanged = Boolean(
    existingConfig?.configured &&
      (host.trim().toLowerCase() !== (existingConfig.host || '').toLowerCase() ||
        port !== existingConfig.port ||
        username.trim() !== (existingConfig.username || ''))
  );
  const passwordMissing = !password.trim() && (!existingConfig?.configured || serverChanged);
  const passwordMessage = existingConfig?.configured
    ? 'Enter the password again: the host, port or username changed.'
    : 'Password is required for the initial setup.';

  const handleTest = async () => {
    if (!host.trim() || !username.trim()) {
      setError('Host and username are required to test the connection.');
      return;
    }
    if (passwordMissing) {
      setError(passwordMessage);
      return;
    }
    setTesting(true);
    setError(null);
    setTestResult(null);

    try {
      const res = await testCalendarSmtp(calendar.id, {
        host: host.trim(),
        port,
        username: username.trim(),
        password: password.trim() || undefined,
        from_email: fromEmail.trim() || username.trim(),
        encryption,
      });
      setTestResult({ success: true, message: res.message || 'Connection verified successfully!' });
    } catch (err) {
      setTestResult({
        success: false,
        message: err instanceof Error ? err.message : 'Connection test failed',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!host.trim() || !username.trim() || !fromEmail.trim()) {
      setError('Host, username, and from email are required.');
      return;
    }
    if (passwordMissing) {
      setError(passwordMessage);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await saveCalendarSmtp(calendar.id, {
        host: host.trim(),
        port,
        username: username.trim(),
        password: password.trim() || undefined,
        from_email: fromEmail.trim(),
        from_name: fromName.trim(),
        reply_to: replyTo.trim(),
        encryption,
      });

      useCalendarsStore.getState().updateCalendarSmtp(calendar.id, true, fromEmail.trim());
      await preferOwnSmtp();
      await finish('SMTP server saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save SMTP configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to remove the custom SMTP configuration for this calendar? Invitations will no longer be sent.')) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await deleteCalendarSmtp(calendar.id);

      useCalendarsStore.getState().updateCalendarSmtp(calendar.id, false, '');
      await finish('SMTP server removed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove SMTP configuration.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent/10 dark:bg-accent/20 border border-accent/40 dark:border-accent/40 flex items-center justify-center text-accent-fg dark:text-accent-fg">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                Sending invitations
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Calendar: <span className="font-semibold text-neutral-700 dark:text-neutral-300">{calendar.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/50 dark:hover:bg-hover transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3 text-neutral-500">
            <Loader2 className="w-6 h-6 animate-spin text-accent-fg" />
            <span className="text-xs">Loading SMTP settings...</span>
          </div>
        ) : (
          <div className="max-h-[80vh] overflow-y-auto">
          <div className="px-6 pt-5 space-y-3">
            <p className="text-xs text-fg-secondary">
              {delivery ? deliveryDescription(delivery) : 'How should this calendar email invitations, updates and replies?'}
            </p>
            <CalendarSendingChooser
              options={options}
              value={selected}
              onChange={(next) => {
                setChoice(next);
                setError(null);
              }}
            />
          </div>
          {selected !== 'custom' ? (
            <div className="p-6 space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-semibold border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-hover text-neutral-700 dark:text-neutral-300 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={applying}
                  onClick={() => void (selected === 'airsend' ? handleUseAirSend() : handleUseAccountSmtp())}
                  className="px-4 py-2 text-xs font-semibold bg-accent hover:bg-accent-hover text-white rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {applying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {applying
                      ? selected === 'account'
                        ? 'Testing the server…'
                        : 'Saving…'
                      : selected === 'airsend'
                        ? "Use AirSend's mail server"
                        : `Use ${account?.smtpHost ?? 'this server'}`}
                  </span>
                </button>
              </div>
            </div>
          ) : (
          <form onSubmit={handleSave} className="p-6 space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {testResult && (
              <div
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs ${
                  testResult.success
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                }`}
              >
                {testResult.success ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  SMTP Host <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="smtp.gmail.com or mail.domain.com"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-accent/40"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Port <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  value={port}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setPort(next);
                    // The server uses exactly the encryption chosen, so match the standard ports.
                    if (next === 465) setEncryption('ssl');
                    else if (next === 587 && encryption === 'ssl') setEncryption('starttls');
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-accent/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Username / Login <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="user@domain.com"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-accent/40"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Password{' '}
                  {!existingConfig?.configured || serverChanged
                    ? <span className="text-red-500">*</span>
                    : '(Leave blank to keep)'}
                </label>
                <input
                  type="password"
                  placeholder={existingConfig?.configured ? '••••••••' : 'App password or login secret'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-accent/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  From Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="calendar@domain.com"
                  value={fromEmail}
                  onChange={(e) => setFromEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-accent/40"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  From Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={fromName}
                  onChange={(e) => setFromName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-accent/40"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Encryption Mode
              </label>
              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="radio"
                    name="encryption"
                    value="starttls"
                    checked={encryption === 'starttls'}
                    onChange={() => setEncryption('starttls')}
                    className="text-accent-fg focus:ring-accent/40"
                  />
                  <span>STARTTLS (Port 587 recommended)</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="radio"
                    name="encryption"
                    value="ssl"
                    checked={encryption === 'ssl'}
                    onChange={() => setEncryption('ssl')}
                    className="text-accent-fg focus:ring-accent/40"
                  />
                  <span>SSL / TLS (Port 465)</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="radio"
                    name="encryption"
                    value="none"
                    checked={encryption === 'none'}
                    onChange={() => setEncryption('none')}
                    className="text-accent-fg focus:ring-accent/40"
                  />
                  <span>None (Unencrypted)</span>
                </label>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-neutral-200 dark:border-neutral-800">
              <div>
                {existingConfig?.configured && (
                  <button
                    type="button"
                    disabled={deleting || saving || testing}
                    onClick={handleDelete}
                    className="px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{deleting ? 'Removing...' : 'Remove SMTP'}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={testing || saving}
                  onClick={handleTest}
                  className="px-3.5 py-2 text-xs font-semibold border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-hover text-neutral-700 dark:text-neutral-300 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  {testing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-accent-fg" />
                  ) : (
                    <Send className="w-3.5 h-3.5 text-neutral-500" />
                  )}
                  <span>{testing ? 'Testing...' : 'Test Connection'}</span>
                </button>

                <button
                  type="submit"
                  disabled={saving || testing}
                  className="px-4 py-2 text-xs font-semibold bg-accent hover:bg-accent-hover text-white rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{saving ? 'Saving...' : 'Save Settings'}</span>
                </button>
              </div>
            </div>
          </form>
          )}
          </div>
        )}
      </div>
    </div>
  );
}
