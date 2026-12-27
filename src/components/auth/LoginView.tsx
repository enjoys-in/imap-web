'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Moon, Sun, Mail } from '@/components/ui/icons';
import { accountsApi, type AutodiscoverResult } from '@/lib/api';
import { ingestSessionPayload } from '@/lib/ingestSession';
import { useSession } from '@/components/providers/SessionProvider';
import { useUiStore } from '@/stores/useUiStore';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { getClientConfig } from '@/config/clientConfig';
import { FluentViewTransition } from '@/components/ui/fluent';
import { ROUTES } from '@/constants';
import { FluentBloomBackground } from './FluentBloomBackground';
import { HyperboxInboxIllustration } from './HyperboxInboxIllustration';
import { LoginSignInForm } from './LoginSignInForm';
import { LoginSetupForm } from './LoginSetupForm';
import { LoginSetupProgress, type SetupLogEntry } from './LoginSetupProgress';

type AuthViewMode = 'welcome' | 'login' | 'setup';

const AUTODISCOVER_DELAY_MS = 2000;

/** Crisp inline AirSend logo mark matching public/icon.svg. */
function AirSendLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="as-mark-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: 'var(--accent)' }} />
          <stop offset="100%" style={{ stopColor: '#003d73' }} />
        </linearGradient>
        <linearGradient id="as-mark-plane" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbeafe" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#as-mark-bg)" />
      <path d="M14 32L50 14L34 50L28 36L14 32Z" fill="url(#as-mark-plane)" />
      <path d="M28 36L50 14" stroke="#005a9e" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M28 36V44L33 39.5" fill="#bae6fd" />
    </svg>
  );
}

export function LoginView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { refreshSession, isAuthenticated } = useSession();
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const { isDark } = useResolvedTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const appVersion = getClientConfig().appVersion;

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(ROUTES.INBOX);
    }
  }, [isAuthenticated, router]);

  const [view, setView] = useState<AuthViewMode>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [usesSameCredentials, setUsesSameCredentials] = useState(true);
  const [smtpUsername, setSmtpUsername] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');

  // Autodiscovered / manual IMAP & SMTP settings
  const [imapHost, setImapHost] = useState('');
  const [imapPort, setImapPort] = useState(993);
  const [imapSecure, setImapSecure] = useState(true);

  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpEnabled, setSmtpEnabled] = useState(true);

  // Autodiscover state
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoveryResult, setDiscoveryResult] = useState<AutodiscoverResult | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Form submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Live Setup Progress State
  const [isSetupRunning, setIsSetupRunning] = useState(false);
  const [setupProgress, setSetupProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('init');
  const [failedStep, setFailedStep] = useState<string | null>(null);
  const [stepResults, setStepResults] = useState<Record<string, 'running' | 'success' | 'warning' | 'error'>>({});
  const [copiedLogs, setCopiedLogs] = useState(false);
  const [setupLogs, setSetupLogs] = useState<SetupLogEntry[]>([]);
  const setupAbortRef = useRef<AbortController | null>(null);

  const lastDiscoveredEmailRef = useRef('');
  const hostsAutoFilledRef = useRef(false);
  const imapEditedRef = useRef(false);
  const smtpEditedRef = useRef(false);

  useEffect(() => {
    return () => {
      setupAbortRef.current?.abort();
    };
  }, []);

  const triggerAutodiscovery = useCallback(
    async (targetEmail: string) => {
      const clean = targetEmail.trim();
      if (!clean.includes('@') || (clean.split('@')[1]?.length ?? 0) < 3) return;

      lastDiscoveredEmailRef.current = clean;
      setIsDiscovering(true);
      setErrorMessage(null);

      try {
        const res = await accountsApi.autodiscover(clean);
        if (res) {
          hostsAutoFilledRef.current = true;
          setDiscoveryResult(res);
          if (!imapEditedRef.current) {
            setImapHost(res.imap.host);
            setImapPort(res.imap.port);
            setImapSecure(res.imap.secure);
          }
          if (!smtpEditedRef.current) {
            setSmtpHost(res.smtp.host);
            setSmtpPort(res.smtp.port);
            setSmtpSecure(res.smtp.secure);
          }
          if (res.displayName && !displayName) {
            setDisplayName(res.displayName);
          }
        } else {
          setDiscoveryResult(null);
          if (hostsAutoFilledRef.current) {
            hostsAutoFilledRef.current = false;
            if (!imapEditedRef.current) {
              setImapHost('');
              setImapPort(993);
              setImapSecure(true);
            }
            if (!smtpEditedRef.current) {
              setSmtpHost('');
              setSmtpPort(587);
              setSmtpSecure(false);
            }
          }
        }
      } catch {
        // Handled gracefully
      } finally {
        setIsDiscovering(false);
      }
    },
    [displayName]
  );

  useEffect(() => {
    if (view !== 'setup' || isSetupRunning) return;
    const clean = email.trim();
    if (!clean || clean === lastDiscoveredEmailRef.current) return;

    const timer = setTimeout(() => {
      void triggerAutodiscovery(clean);
    }, AUTODISCOVER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [view, email, isSetupRunning, triggerAutodiscovery]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const res = await accountsApi.login(email.trim(), password);
      if (res && res.success) {
        await ingestSessionPayload(res.result ?? res, { queryClient });
        await refreshSession();
        router.push(ROUTES.INBOX);
        return;
      }
      throw new Error(res?.message || 'Authentication failed');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      if (
        msg.toLowerCase().includes('not authenticated') ||
        msg.toLowerCase().includes('not found') ||
        msg.toLowerCase().includes('invalid operation')
      ) {
        setInfoMessage(
          'This account has not been configured on AirSend yet. Continue with Setup to auto-discover your mail server.'
        );
        setView('setup');
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLogs = () => {
    const text = setupLogs.map((l) => `[${l.time}] ${l.text}`).join('\n');
    void navigator.clipboard.writeText(text);
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 2000);
  };

  const resetSetupState = useCallback((options?: { openAdvanced?: boolean; keepError?: boolean }) => {
    if (setupAbortRef.current) {
      setupAbortRef.current.abort();
      setupAbortRef.current = null;
    }
    setIsSubmitting(false);
    setIsSetupRunning(false);
    setSetupProgress(0);
    setCurrentStep('init');
    setFailedStep(null);
    setStepResults({});
    setSetupLogs([]);
    if (!options?.keepError) setErrorMessage(null);
    if (options?.openAdvanced) setShowAdvanced(true);
  }, []);

  const runSetup = async (overrideSkipSmtp?: boolean) => {
    const useSmtp = overrideSkipSmtp === undefined ? smtpEnabled : !overrideSkipSmtp;
    if (overrideSkipSmtp) setSmtpEnabled(false);

    if (!email || !password) {
      setErrorMessage('Email and password are required.');
      return;
    }
    if (!imapHost) {
      setErrorMessage('The IMAP host must be specified.');
      return;
    }
    if (useSmtp && !smtpHost) {
      setErrorMessage('Specify the SMTP host, or turn off sending (SMTP) to set up this account for reading only.');
      return;
    }

    setupAbortRef.current?.abort();
    const controller = new AbortController();
    setupAbortRef.current = controller;

    setIsSubmitting(true);
    setIsSetupRunning(true);
    setSetupProgress(8);
    setCurrentStep('init');
    setFailedStep(null);
    setStepResults({});
    setErrorMessage(null);
    setInfoMessage(null);
    setSetupLogs([
      {
        id: `log-${Date.now()}`,
        time: new Date().toLocaleTimeString(),
        text: `[INIT] Starting account provisioning for ${email.trim()}...`,
        status: 'running',
      },
    ]);

    try {
      const payload = {
        imap_host: imapHost.trim(),
        imap_port: Number(imapPort),
        imap_secure: Boolean(imapSecure),
        imap_username: email.trim(),
        imap_password: password,
        display_name: displayName.trim() || email.split('@')[0],
        ...(useSmtp || (smtpEditedRef.current && smtpHost.trim())
          ? {
              smtp_host: smtpHost.trim(),
              smtp_port: Number(smtpPort),
              smtp_secure: Boolean(smtpSecure),
              smtp_username: usesSameCredentials ? email.trim() : smtpUsername.trim() || email.trim(),
              smtp_password: usesSameCredentials ? password : smtpPassword || password,
              uses_same_credentials: usesSameCredentials,
            }
          : { uses_same_credentials: true }),
      };

      const res = await accountsApi.setupAccountStream(
        payload,
        (event) => {
          if (controller.signal.aborted) return;
          if (!useSmtp && event.step === 'smtp_verify') return;
          setSetupProgress(event.progress);
          setCurrentStep(event.step);
          setStepResults((prev) => ({ ...prev, [event.step]: event.status }));
          if (event.status === 'error') {
            setFailedStep(
              event.step !== 'error'
                ? event.step
                : /smtp/i.test(event.message || '')
                ? 'smtp_verify'
                : 'imap_connect'
            );
          }
          setSetupLogs((prev) => [
            ...prev,
            {
              id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              time: new Date().toLocaleTimeString(),
              text: event.message,
              status: event.status,
            },
          ]);
        },
        { skipSmtp: !useSmtp, signal: controller.signal }
      );

      if (controller.signal.aborted) return;
      if (res) {
        setSetupProgress(100);
        setCurrentStep('complete');
        await ingestSessionPayload(res, { queryClient });
        await refreshSession();
        setTimeout(() => {
          router.push(ROUTES.INBOX);
        }, 1200);
      }
    } catch (err: unknown) {
      if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Connection test failed. Please verify credentials and server settings.';
      setErrorMessage(msg);
      setCurrentStep('error');
      setFailedStep((prev) => prev || (/smtp/i.test(msg) ? 'smtp_verify' : 'imap_connect'));
      setSetupLogs((prev) => [
        ...prev,
        {
          id: `log-${Date.now()}`,
          time: new Date().toLocaleTimeString(),
          text: `[ERR] ${msg}`,
          status: 'error',
        },
      ]);
    } finally {
      if (setupAbortRef.current === controller) {
        setupAbortRef.current = null;
        setIsSubmitting(false);
      }
    }
  };

  const handleSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSetup();
  };

  const navigate = (next: AuthViewMode) => {
    if (isSetupRunning) resetSetupState();
    setErrorMessage(null);
    setInfoMessage(null);
    setView(next);
  };

  return (
    <div className="h-full w-full relative overflow-y-auto flex flex-col justify-between px-5 py-6 sm:px-8 font-sans">
      <FluentBloomBackground />

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-h-[32px]">
          {view !== 'welcome' && (
            <button
              type="button"
              onClick={() => navigate('welcome')}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <AirSendLogo className="w-7 h-7" />
              <span className="text-[15px] font-semibold tracking-tight text-fg group-hover:opacity-80 transition-opacity">
                AirSend
              </span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
          title={mounted ? (isDark ? 'Switch to light theme' : 'Switch to dark theme') : 'Toggle theme'}
          aria-label="Toggle theme"
        >
          {mounted ? (isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />) : <Sun className="w-4 h-4" />}
        </button>
      </header>

      {/* Centered Minimal Stage */}
      <div className="relative z-10 w-full flex-1 flex items-center justify-center py-8">
        <div
          className={`w-full transition-all duration-200 ${
            isSetupRunning ? 'max-w-[460px]' : 'max-w-[400px]'
          }`}
        >
          {view === 'welcome' && (
            <FluentViewTransition viewKey="welcome">
              <div className="flex flex-col items-center text-center">
                <HyperboxInboxIllustration className="w-44 h-36 mb-4" />

                <h1 className="text-[1.45rem] font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
                  Add your first account
                </h1>
                <p className="text-[13.5px] text-neutral-600 dark:text-neutral-300 max-w-[320px] leading-relaxed mt-2">
                  Read Gmail, Outlook, iCloud, and all your other mail in one fast, calm inbox.
                </p>

                <div className="w-full max-w-[310px] mt-7 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => navigate('setup')}
                    className="w-full h-10 rounded-lg bg-[#18181b] hover:bg-[#27272a] text-[#fafafa] dark:bg-[#f2f2f5] dark:hover:bg-white dark:text-[#18181b] text-[13px] font-semibold transition-colors cursor-pointer shadow-xs"
                  >
                    Get started
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="w-full h-10 rounded-lg border border-neutral-300 dark:border-white/20 bg-white/95 dark:bg-[#1b1b21]/92 hover:bg-neutral-100 dark:hover:bg-[#25252d] text-neutral-900 dark:text-neutral-100 text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowAdvanced(true);
                    navigate('setup');
                  }}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Other provider</span>
                </button>
              </div>
            </FluentViewTransition>
          )}

          {view !== 'welcome' && (
            <div className="rounded-2xl p-6 sm:p-8 bg-canvas dark:bg-[#191b20] border border-line shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.04)] dark:shadow-none">
              {view === 'login' && (
                <FluentViewTransition viewKey="login">
                  <LoginSignInForm
                    email={email}
                    password={password}
                    isSubmitting={isSubmitting}
                    errorMessage={errorMessage}
                    infoMessage={infoMessage}
                    onEmailChange={setEmail}
                    onPasswordChange={setPassword}
                    onDismissError={() => setErrorMessage(null)}
                    onDismissInfo={() => setInfoMessage(null)}
                    onBack={() => navigate('welcome')}
                    onSwitchToSetup={() => navigate('setup')}
                    onSubmit={handleLoginSubmit}
                  />
                </FluentViewTransition>
              )}

              {view === 'setup' && (
                <FluentViewTransition viewKey={isSetupRunning ? 'setup-progress' : 'setup-form'}>
                  {isSetupRunning ? (
                    <LoginSetupProgress
                      email={email}
                      imapHost={imapHost}
                      imapPort={imapPort}
                      smtpHost={smtpHost}
                      smtpPort={smtpPort}
                      smtpEnabled={smtpEnabled}
                      setupProgress={setupProgress}
                      currentStep={currentStep}
                      failedStep={failedStep}
                      stepResults={stepResults}
                      setupLogs={setupLogs}
                      copiedLogs={copiedLogs}
                      errorMessage={errorMessage}
                      onCopyLogs={handleCopyLogs}
                      onReset={resetSetupState}
                      onRetry={(overrideSkipSmtp) => void runSetup(overrideSkipSmtp)}
                      onOpenInbox={() => router.push(ROUTES.INBOX)}
                    />
                  ) : (
                    <LoginSetupForm
                      email={email}
                      displayName={displayName}
                      password={password}
                      imapHost={imapHost}
                      imapPort={imapPort}
                      imapSecure={imapSecure}
                      smtpHost={smtpHost}
                      smtpPort={smtpPort}
                      smtpSecure={smtpSecure}
                      smtpEnabled={smtpEnabled}
                      usesSameCredentials={usesSameCredentials}
                      smtpUsername={smtpUsername}
                      smtpPassword={smtpPassword}
                      isDiscovering={isDiscovering}
                      discoveryResult={discoveryResult}
                      showAdvanced={showAdvanced}
                      isSubmitting={isSubmitting}
                      errorMessage={errorMessage}
                      infoMessage={infoMessage}
                      onEmailChange={setEmail}
                      onDisplayNameChange={setDisplayName}
                      onPasswordChange={setPassword}
                      onImapHostChange={(value) => {
                        imapEditedRef.current = Boolean(value.trim());
                        setImapHost(value);
                      }}
                      onImapPortChange={(value) => {
                        imapEditedRef.current = true;
                        setImapPort(value);
                      }}
                      onImapSecureChange={(value) => {
                        imapEditedRef.current = true;
                        setImapSecure(value);
                      }}
                      onSmtpHostChange={(value) => {
                        smtpEditedRef.current = Boolean(value.trim());
                        setSmtpHost(value);
                      }}
                      onSmtpPortChange={(value) => {
                        smtpEditedRef.current = true;
                        setSmtpPort(value);
                      }}
                      onSmtpSecureChange={(value) => {
                        smtpEditedRef.current = true;
                        setSmtpSecure(value);
                      }}
                      onSmtpEnabledChange={setSmtpEnabled}
                      onUsesSameCredentialsChange={setUsesSameCredentials}
                      onSmtpUsernameChange={setSmtpUsername}
                      onSmtpPasswordChange={setSmtpPassword}
                      onToggleAdvanced={() => setShowAdvanced((v) => !v)}
                      onDismissError={() => setErrorMessage(null)}
                      onDismissInfo={() => setInfoMessage(null)}
                      onBack={() => navigate('welcome')}
                      onSwitchToLogin={() => navigate('login')}
                      onSubmit={handleSetupSubmit}
                    />
                  )}
                </FluentViewTransition>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quiet Footer */}
      <footer className="relative z-10 flex items-center justify-center gap-3 text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
        <a
          href="https://airsend.in"
          target="_blank"
          rel="noreferrer"
          className="hover:text-neutral-950 dark:hover:text-white transition-colors"
        >
          airsend.in
        </a>
        <span aria-hidden="true">&middot;</span>
        <span>v{appVersion}</span>
      </footer>
    </div>
  );
}
