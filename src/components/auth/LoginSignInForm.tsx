'use client';

import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Info,
  Lock,
  Mail,
  X,
} from '@/components/ui/icons';
import { OAuthSignInButtons } from './OAuthSignInButtons';
import { FluentButton, FluentInput } from '@/components/ui/fluent';

interface LoginSignInFormProps {
  email: string;
  password: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  infoMessage: string | null;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onDismissError: () => void;
  onDismissInfo: () => void;
  onBack: () => void;
  onSwitchToSetup: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function LoginSignInForm({
  email,
  password,
  isSubmitting,
  errorMessage,
  infoMessage,
  onEmailChange,
  onPasswordChange,
  onDismissError,
  onDismissInfo,
  onBack,
  onSwitchToSetup,
  onSubmit,
}: LoginSignInFormProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <div>
          <h1 className="text-[1.375rem] font-semibold tracking-tight text-fg">Sign in</h1>
          <p className="text-xs sm:text-[13px] text-fg-muted mt-0.5">to continue to AirSend</p>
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
            onClick={onDismissError}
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
            onClick={onDismissInfo}
            className="text-fg-muted hover:text-fg cursor-pointer shrink-0"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <OAuthSignInButtons disabled={isSubmitting} />

      <form onSubmit={onSubmit} className="space-y-4">
        <FluentInput
          type="email"
          name="email"
          autoComplete="email"
          label="Email address"
          required
          autoFocus
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="you@domain.com"
          icon={<Mail className="w-4 h-4" />}
          className="rounded-lg h-10 bg-canvas dark:bg-[#14161b] border-line backdrop-blur-none"
        />

        <FluentInput
          isPassword
          name="password"
          autoComplete="current-password"
          label="Password"
          required
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          placeholder="Enter your password"
          icon={<Lock className="w-4 h-4" />}
          className="rounded-lg h-10 bg-canvas dark:bg-[#14161b] border-line backdrop-blur-none"
        />

        <FluentButton
          type="submit"
          variant="accent"
          className="w-full h-10 py-0 rounded-lg text-[13px] font-semibold normal-case tracking-normal shadow-none"
          isLoading={isSubmitting}
        >
          Sign in
        </FluentButton>
      </form>

      <div className="pt-3 border-t border-line text-center">
        <button
          type="button"
          onClick={onSwitchToSetup}
          className="text-xs font-medium text-accent-fg hover:underline cursor-pointer"
        >
          Set up a new mail account
        </button>
      </div>
    </div>
  );
}
