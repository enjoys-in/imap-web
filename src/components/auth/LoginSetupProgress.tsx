'use client';

import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  RotateCw,
  ShieldCheck,
  Terminal,
  XCircle,
} from '@/components/ui/icons';
import { FluentButton } from '@/components/ui/fluent';

export interface SetupLogEntry {
  id: string;
  time: string;
  text: string;
  status: 'running' | 'success' | 'warning' | 'error';
}

interface LoginSetupProgressProps {
  email: string;
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  smtpEnabled: boolean;
  setupProgress: number;
  currentStep: string;
  failedStep: string | null;
  stepResults: Record<string, 'running' | 'success' | 'warning' | 'error'>;
  setupLogs: SetupLogEntry[];
  copiedLogs: boolean;
  errorMessage: string | null;
  onCopyLogs: () => void;
  onReset: (options?: { openAdvanced?: boolean; keepError?: boolean }) => void;
  onRetry: (overrideSkipSmtp?: boolean) => void;
  onOpenInbox: () => void;
}

const STEP_ORDER = ['init', 'imap_connect', 'smtp_verify', 'mailbox_sync', 'email_fetch', 'provision_account', 'complete'];

export function LoginSetupProgress({
  email,
  imapHost,
  imapPort,
  smtpHost,
  smtpPort,
  smtpEnabled,
  setupProgress,
  currentStep,
  failedStep,
  stepResults,
  setupLogs,
  copiedLogs,
  errorMessage,
  onCopyLogs,
  onReset,
  onRetry,
  onOpenInbox,
}: LoginSetupProgressProps) {
  const logsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [setupLogs]);

  const steps = [
    {
      id: 'imap_connect',
      label: 'IMAP TLS Authentication',
      activeText: `Connecting to ${imapHost || 'imap.server'}:${imapPort} (TLS 1.3)...`,
      completedText: `TLS 1.3 verified on port ${imapPort}.`,
    },
    {
      id: 'smtp_verify',
      label: 'Outbound SMTP Handshake',
      activeText: `Testing STARTTLS on ${smtpHost || 'smtp.server'}:${smtpPort}...`,
      completedText: 'Outbound relay verified.',
    },
    {
      id: 'mailbox_sync',
      label: 'Discovering Mailboxes',
      activeText: 'Inspecting remote folders (INBOX, Sent, Drafts)...',
      completedText: 'Mailbox folders mapped & synchronized.',
    },
    {
      id: 'email_fetch',
      label: 'Priming Offline Cache',
      activeText: 'Syncing headers to local offline database...',
      completedText: 'Local cache ready for instant search.',
    },
    {
      id: 'provision_account',
      label: 'Finalizing Security Tokens',
      activeText: 'Issuing session tokens & credentials...',
      completedText: 'Session active. Account provisioned.',
    },
  ].filter((step) => smtpEnabled || step.id !== 'smtp_verify');

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Status Header & Progress Meter */}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-fg">
              {currentStep === 'complete'
                ? 'Account connected'
                : currentStep === 'error'
                ? 'Connection failed'
                : 'Connecting mailbox…'}
            </h2>
            <p className="text-xs text-fg-muted truncate">{email}</p>
          </div>
          <span
            className={`text-lg font-mono font-bold tabular-nums shrink-0 ${
              currentStep === 'error'
                ? 'text-red-500'
                : currentStep === 'complete'
                ? 'text-emerald-500'
                : 'text-accent-fg'
            }`}
          >
            {setupProgress}%
          </span>
        </div>

        <div className="w-full h-2 rounded-full bg-neutral-200/90 dark:bg-neutral-800 overflow-hidden relative">
          <div
            className={`h-full transition-all duration-500 ease-out rounded-full relative overflow-hidden ${
              currentStep === 'error'
                ? 'bg-red-500'
                : currentStep === 'complete'
                ? 'bg-emerald-500'
                : 'bg-accent'
            }`}
            style={{ width: `${Math.max(5, setupProgress)}%` }}
          >
            {currentStep !== 'error' && currentStep !== 'complete' && (
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-[progress_1.8s_ease-in-out_infinite]" />
            )}
          </div>
        </div>
      </div>

      {/* Multi-Stage Verification Stepper */}
      <div className="space-y-2.5 py-1">
        {steps.map((step, idx, arr) => {
          const isLast = idx === arr.length - 1;
          let status: 'completed' | 'active' | 'error' | 'pending' = 'pending';

          if (currentStep === 'complete') {
            status = 'completed';
          } else if (currentStep === 'error') {
            const errStep = failedStep || 'imap_connect';
            if (errStep === step.id) status = 'error';
            else if (STEP_ORDER.indexOf(errStep) > STEP_ORDER.indexOf(step.id)) status = 'completed';
            else status = 'pending';
          } else {
            const result = stepResults[step.id];
            const currentIdx = STEP_ORDER.indexOf(currentStep);
            const thisIdx = STEP_ORDER.indexOf(step.id);
            if (result === 'error') status = 'error';
            else if (result === 'success' || result === 'warning') status = 'completed';
            else if (currentIdx > thisIdx) status = 'completed';
            else if (result === 'running' || currentIdx === thisIdx) status = 'active';
          }

          return (
            <div key={step.id} className="relative flex items-start gap-3">
              {!isLast && (
                <div
                  className={`absolute left-[13px] top-[26px] bottom-[-6px] w-[1.5px] transition-colors duration-300 ${
                    status === 'completed'
                      ? 'bg-emerald-500/60'
                      : status === 'active'
                      ? 'bg-accent/50'
                      : 'bg-line'
                  }`}
                />
              )}

              <div className="relative shrink-0 z-10">
                {status === 'completed' && (
                  <div className="w-7 h-7 rounded-full bg-emerald-500/15 border border-emerald-500/50 text-emerald-500 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                )}
                {status === 'active' && (
                  <div className="w-7 h-7 rounded-full bg-accent-soft border-2 border-accent text-accent-fg flex items-center justify-center">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                )}
                {status === 'error' && (
                  <div className="w-7 h-7 rounded-full bg-red-500/15 border-2 border-red-500 text-red-500 flex items-center justify-center">
                    <XCircle className="w-4 h-4" />
                  </div>
                )}
                {status === 'pending' && (
                  <div className="w-7 h-7 rounded-full bg-surface border border-line text-fg-muted flex items-center justify-center font-mono text-[11px] font-semibold">
                    {idx + 1}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold truncate ${
                      status === 'active'
                        ? 'text-accent-fg'
                        : status === 'completed'
                        ? 'text-fg'
                        : status === 'error'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-fg-muted'
                    }`}
                  >
                    {step.label}
                  </span>

                  {status === 'completed' && stepResults[step.id] === 'warning' && (
                    <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30">
                      WARN
                    </span>
                  )}
                  {status === 'completed' && stepResults[step.id] !== 'warning' && (
                    <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/25">
                      OK
                    </span>
                  )}
                  {status === 'active' && (
                    <span className="text-[10px] font-mono font-bold text-accent-fg bg-accent-soft px-1.5 py-0.5 rounded border border-accent/30">
                      LIVE
                    </span>
                  )}
                  {status === 'error' && (
                    <span className="text-[10px] font-mono font-bold text-red-500 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/30">
                      FAIL
                    </span>
                  )}
                </div>

                <p
                  className={`text-[11px] leading-tight truncate mt-0.5 ${
                    status === 'active'
                      ? 'text-fg-secondary'
                      : status === 'error'
                      ? 'text-red-500 dark:text-red-400'
                      : 'text-fg-muted'
                  }`}
                >
                  {status === 'active'
                    ? step.activeText
                    : status === 'completed'
                    ? step.completedText
                    : status === 'error'
                    ? 'Server handshake or credentials rejected.'
                    : 'Waiting for previous step...'}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Diagnostics Console */}
      <div className="rounded-lg overflow-hidden border border-neutral-800 bg-[#0d1117] text-neutral-300 text-xs">
        <div className="bg-[#161b22] px-3 py-2 border-b border-neutral-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-[11px] font-mono font-medium text-neutral-300">Live diagnostics</span>
            {currentStep !== 'complete' && currentStep !== 'error' && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-[9px] font-mono text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                STREAM
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onCopyLogs}
            className="p-1 rounded text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors flex items-center gap-1 text-[10px] font-mono cursor-pointer"
            title="Copy diagnostics to clipboard"
          >
            {copiedLogs ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400 font-bold">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <div
          ref={logsContainerRef}
          className="p-3 font-mono text-[11px] max-h-36 overflow-y-auto space-y-1.5 select-text"
        >
          {setupLogs.map((log) => {
            const match = log.text.match(/^\[([A-Z]+)\]\s*(.*)$/);
            const tag = match ? match[1] : null;
            const body = match ? match[2] : log.text;

            return (
              <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                <span className="text-neutral-500 shrink-0 select-none text-[10px]">[{log.time}]</span>
                {tag && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded border shrink-0 uppercase tracking-wider ${
                      tag === 'IMAP'
                        ? 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                        : tag === 'SMTP'
                        ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                        : tag === 'SYNC'
                        ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
                        : tag === 'CACHE'
                        ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                        : tag === 'AUTH'
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        : tag === 'DONE'
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : tag === 'ERR'
                        ? 'bg-red-500/15 text-red-400 border-red-500/30'
                        : 'bg-neutral-800 text-neutral-300 border-neutral-700'
                    }`}
                  >
                    {tag}
                  </span>
                )}
                <span
                  className={`flex-1 break-words ${
                    log.status === 'success' || tag === 'DONE'
                      ? 'text-emerald-400'
                      : log.status === 'error' || tag === 'ERR'
                      ? 'text-red-400 font-medium'
                      : log.status === 'warning'
                      ? 'text-amber-400'
                      : 'text-neutral-300'
                  }`}
                >
                  {body}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cancel / Reset Controls while running */}
      {currentStep !== 'complete' && currentStep !== 'error' && (
        <div className="flex items-center justify-end gap-2">
          <FluentButton
            type="button"
            variant="secondary"
            size="sm"
            className="rounded-lg normal-case tracking-normal font-semibold"
            onClick={() => onReset()}
          >
            Cancel &amp; reset
          </FluentButton>
          <FluentButton
            type="button"
            variant="secondary"
            size="sm"
            className="rounded-lg normal-case tracking-normal font-semibold"
            icon={<RotateCw className="w-3.5 h-3.5" />}
            onClick={() => onRetry()}
          >
            Retry
          </FluentButton>
        </div>
      )}

      {/* Diagnostic Resolution Panel on Error */}
      {currentStep === 'error' && (
        <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 space-y-2.5 animate-in fade-in duration-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold text-red-900 dark:text-red-200">Connection diagnostic</h4>
              <p className="text-[11px] text-red-800 dark:text-red-300 leading-relaxed">
                {errorMessage || 'Unable to establish a secure handshake with the mail server.'}
              </p>
            </div>
          </div>

          <div className="bg-white/70 dark:bg-black/30 rounded-lg p-2.5 border border-red-200/70 dark:border-red-900/40 space-y-1 text-[11px] text-fg-secondary">
            <div className="font-semibold text-fg flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-accent-fg" />
              <span>Quick checks</span>
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] text-fg-muted">
              <li>If 2FA is enabled, use an App Password instead of your account password.</li>
              <li>
                Verify IMAP port ({imapPort}){smtpEnabled ? ` and SMTP port (${smtpPort})` : ''} on{' '}
                {imapHost || 'your server'}.
              </li>
              <li>Ensure the username matches your full email address ({email}).</li>
            </ul>
          </div>

          <div className="space-y-2 pt-0.5">
            {(failedStep === 'smtp_verify' || /smtp/i.test(errorMessage || '')) && smtpEnabled && (
              <FluentButton
                type="button"
                variant="secondary"
                size="sm"
                className="w-full rounded-lg normal-case tracking-normal font-semibold border-amber-400/60 dark:border-amber-600/50 text-amber-800 dark:text-amber-300"
                onClick={() => onRetry(true)}
              >
                Continue without SMTP (read-only IMAP)
              </FluentButton>
            )}
            <div className="grid grid-cols-3 gap-2">
              <FluentButton
                type="button"
                variant="secondary"
                size="sm"
                className="w-full rounded-lg normal-case tracking-normal font-semibold !px-2"
                onClick={() => onReset({ openAdvanced: true, keepError: true })}
              >
                Adjust
              </FluentButton>
              <FluentButton
                type="button"
                variant="secondary"
                size="sm"
                className="w-full rounded-lg normal-case tracking-normal font-semibold !px-2"
                onClick={() => onReset()}
              >
                Reset
              </FluentButton>
              <FluentButton
                type="button"
                variant="accent"
                size="sm"
                className="w-full rounded-lg normal-case tracking-normal font-semibold !px-2"
                icon={<RotateCw className="w-3.5 h-3.5" />}
                onClick={() => onRetry()}
              >
                Retry
              </FluentButton>
            </div>
          </div>
        </div>
      )}

      {/* Completion Card */}
      {currentStep === 'complete' && (
        <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between gap-3 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Account ready</h4>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300 truncate">
                Opening your inbox…
              </p>
            </div>
          </div>
          <FluentButton
            type="button"
            variant="accent"
            size="sm"
            className="rounded-lg normal-case tracking-normal font-semibold shrink-0"
            onClick={onOpenInbox}
          >
            Open inbox
          </FluentButton>
        </div>
      )}
    </div>
  );
}
