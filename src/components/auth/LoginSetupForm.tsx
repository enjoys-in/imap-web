'use client';

import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  Lock,
  Mail,
  User,
  X,
} from '@/components/ui/icons';
import type { AutodiscoverResult } from '@/lib/api';
import { FluentButton, FluentInput } from '@/components/ui/fluent';

interface LoginSetupFormProps {
  email: string;
  displayName: string;
  password: string;
  imapHost: string;
  imapPort: number;
  imapSecure: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpEnabled: boolean;
  usesSameCredentials: boolean;
  smtpUsername: string;
  smtpPassword: string;
  isDiscovering: boolean;
  discoveryResult: AutodiscoverResult | null;
  showAdvanced: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  infoMessage: string | null;
  onEmailChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onImapHostChange: (value: string) => void;
  onImapPortChange: (value: number) => void;
  onImapSecureChange: (value: boolean) => void;
  onSmtpHostChange: (value: string) => void;
  onSmtpPortChange: (value: number) => void;
  onSmtpSecureChange: (value: boolean) => void;
  onSmtpEnabledChange: (value: boolean) => void;
  onUsesSameCredentialsChange: (value: boolean) => void;
  onSmtpUsernameChange: (value: string) => void;
  onSmtpPasswordChange: (value: string) => void;
  onToggleAdvanced: () => void;
  onDismissError: () => void;
  onDismissInfo: () => void;
  onBack: () => void;
  onSwitchToLogin: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const fieldClass =
  'w-full h-9 px-2.5 rounded-lg border border-line bg-canvas dark:bg-[#14161b] text-xs text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors';

function DiscoveryNote({ result }: { result: AutodiscoverResult }) {
  let label = 'Provider preset detected';
  if (result.source === 'thunderbird') label = 'Detected via Thunderbird XML';
  else if (result.source === 'outlook') label = 'Detected via Outlook Autodiscover';
  else if (result.source === 'mx') label = `Detected via DNS MX (${result.domain})`;

  return (
    <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </div>
  );
}

export function LoginSetupForm(props: LoginSetupFormProps) {
  const {
    email,
    displayName,
    password,
    imapHost,
    imapPort,
    imapSecure,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpEnabled,
    usesSameCredentials,
    smtpUsername,
    smtpPassword,
    isDiscovering,
    discoveryResult,
    showAdvanced,
    isSubmitting,
    errorMessage,
    infoMessage,
  } = props;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <button
          type="button"
          onClick={props.onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <div>
          <h1 className="text-[1.375rem] font-semibold tracking-tight text-fg">Set up account</h1>
          <p className="text-xs sm:text-[13px] text-fg-muted mt-0.5">
            {smtpEnabled
              ? 'We will detect your IMAP & SMTP settings automatically.'
              : 'Read-only IMAP mode — outgoing SMTP is disabled.'}
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200 text-xs flex gap-2 items-start"
        >
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1 leading-relaxed">{errorMessage}</div>
          <button
            type="button"
            onClick={props.onDismissError}
            className="text-red-500 hover:text-red-700 dark:hover:text-red-300 cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {infoMessage && (
        <div
          role="status"
          className="p-3 rounded-lg bg-accent-soft border border-accent/20 text-fg text-xs flex gap-2 items-start"
        >
          <Info className="w-4 h-4 text-accent-fg shrink-0 mt-0.5" />
          <div className="flex-1 leading-relaxed">{infoMessage}</div>
          <button
            type="button"
            onClick={props.onDismissInfo}
            className="text-fg-muted hover:text-fg cursor-pointer shrink-0"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <form onSubmit={props.onSubmit} className="space-y-3.5">
        <FluentInput
          type="email"
          name="email"
          autoComplete="email"
          label="Email address"
          required
          autoFocus
          value={email}
          onChange={(e) => props.onEmailChange(e.target.value)}
          placeholder="you@domain.com"
          icon={<Mail className="w-4 h-4" />}
          rightElement={isDiscovering ? <Loader2 className="w-4 h-4 animate-spin text-accent-fg" /> : null}
          className="rounded-lg h-10 bg-canvas dark:bg-[#14161b] border-line backdrop-blur-none"
        />

        {discoveryResult && <DiscoveryNote result={discoveryResult} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FluentInput
            type="text"
            name="displayName"
            autoComplete="name"
            label="Display name"
            value={displayName}
            onChange={(e) => props.onDisplayNameChange(e.target.value)}
            placeholder="Your name"
            icon={<User className="w-3.5 h-3.5" />}
            className="rounded-lg h-10 bg-canvas dark:bg-[#14161b] border-line backdrop-blur-none"
          />

          <FluentInput
            isPassword
            name="password"
            autoComplete="current-password"
            label="Password"
            required
            value={password}
            onChange={(e) => props.onPasswordChange(e.target.value)}
            placeholder="Mailbox password"
            icon={<Lock className="w-3.5 h-3.5" />}
            className="rounded-lg h-10 bg-canvas dark:bg-[#14161b] border-line backdrop-blur-none"
          />
        </div>

        {/* Minimal Server Summary & Manual Settings */}
        <div className="rounded-lg border border-line bg-surface/60 dark:bg-white/[0.02] overflow-hidden">
          <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-fg-secondary">Server settings</span>
            <button
              type="button"
              onClick={props.onToggleAdvanced}
              aria-expanded={showAdvanced}
              className="inline-flex items-center gap-1 font-medium text-accent-fg hover:underline cursor-pointer"
            >
              <span>{showAdvanced ? 'Done' : 'Edit'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${showAdvanced ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          <div className="px-3 pb-2.5 space-y-1 text-[11px] font-mono text-fg-muted">
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans">IMAP</span>
              <span className="text-fg truncate">
                {imapHost || 'imap.domain.com'}:{imapPort} ({imapSecure ? 'SSL/TLS' : 'Plain'})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans">SMTP</span>
              <span className="text-fg truncate">
                {smtpEnabled
                  ? `${smtpHost || 'smtp.domain.com'}:${smtpPort} (${smtpSecure ? 'SSL' : 'STARTTLS'})`
                  : 'Disabled'}
              </span>
            </div>
          </div>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
              showAdvanced ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
            aria-hidden={!showAdvanced}
          >
            <div className="overflow-hidden">
              <div className="px-3 py-3 border-t border-line space-y-3 text-xs">
                <div className="space-y-1.5">
                  <span className="font-medium text-fg text-[11px] block">Incoming (IMAP)</span>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      tabIndex={showAdvanced ? 0 : -1}
                      value={imapHost}
                      onChange={(e) => props.onImapHostChange(e.target.value)}
                      placeholder="imap.domain.com"
                      className={`col-span-2 ${fieldClass}`}
                    />
                    <input
                      type="number"
                      tabIndex={showAdvanced ? 0 : -1}
                      value={imapPort}
                      onChange={(e) => props.onImapPortChange(Number(e.target.value))}
                      aria-label="IMAP port"
                      className={fieldClass}
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer pt-0.5">
                    <input
                      type="checkbox"
                      tabIndex={showAdvanced ? 0 : -1}
                      checked={imapSecure}
                      onChange={(e) => props.onImapSecureChange(e.target.checked)}
                      className="rounded"
                    />
                    <span className="text-fg-secondary text-[11px]">Use SSL/TLS</span>
                  </label>
                </div>

                {smtpEnabled && (
                  <>
                    <div className="space-y-1.5 pt-2.5 border-t border-line">
                      <span className="font-medium text-fg text-[11px] block">Outgoing (SMTP)</span>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          tabIndex={showAdvanced ? 0 : -1}
                          value={smtpHost}
                          onChange={(e) => props.onSmtpHostChange(e.target.value)}
                          placeholder="smtp.domain.com"
                          className={`col-span-2 ${fieldClass}`}
                        />
                        <input
                          type="number"
                          tabIndex={showAdvanced ? 0 : -1}
                          value={smtpPort}
                          onChange={(e) => props.onSmtpPortChange(Number(e.target.value))}
                          aria-label="SMTP port"
                          className={fieldClass}
                        />
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          tabIndex={showAdvanced ? 0 : -1}
                          checked={smtpSecure}
                          onChange={(e) => props.onSmtpSecureChange(e.target.checked)}
                          className="rounded"
                        />
                        <span className="text-fg-secondary text-[11px]">Use SSL (Port 465)</span>
                      </label>
                    </div>

                    <div className="pt-2.5 border-t border-line space-y-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          tabIndex={showAdvanced ? 0 : -1}
                          checked={usesSameCredentials}
                          onChange={(e) => props.onUsesSameCredentialsChange(e.target.checked)}
                          className="rounded"
                        />
                        <span className="text-fg-secondary text-[11px]">Use same credentials for SMTP</span>
                      </label>

                      {!usesSameCredentials && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            tabIndex={showAdvanced ? 0 : -1}
                            value={smtpUsername}
                            onChange={(e) => props.onSmtpUsernameChange(e.target.value)}
                            placeholder="SMTP username"
                            className={fieldClass}
                          />
                          <input
                            type="password"
                            tabIndex={showAdvanced ? 0 : -1}
                            value={smtpPassword}
                            onChange={(e) => props.onSmtpPasswordChange(e.target.value)}
                            placeholder="SMTP password"
                            className={fieldClass}
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* SMTP Toggle */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-fg block">Enable sending mail (SMTP)</span>
            <span className="text-[11px] text-fg-muted block">Turn off for read-only IMAP access.</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={smtpEnabled}
            onClick={() => props.onSmtpEnabledChange(!smtpEnabled)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              smtpEnabled
                ? 'bg-accent border-accent'
                : 'bg-neutral-300 dark:bg-neutral-700 border-transparent'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                smtpEnabled ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <FluentButton
          type="submit"
          variant="accent"
          className="w-full h-10 py-0 rounded-lg text-[13px] font-semibold normal-case tracking-normal shadow-none"
          isLoading={isSubmitting}
        >
          Connect account
        </FluentButton>
      </form>

      <div className="pt-3 border-t border-line text-center">
        <button
          type="button"
          onClick={props.onSwitchToLogin}
          className="text-xs font-medium text-accent-fg hover:underline cursor-pointer"
        >
          Already configured? Sign in
        </button>
      </div>
    </div>
  );
}
