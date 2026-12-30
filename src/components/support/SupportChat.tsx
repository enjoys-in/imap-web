'use client';

import React, { Component, useMemo, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  ChatBot,
  type ConversationsConfig,
  type HomeScreenAction,
  type HomeScreenConfig,
  type MarkdownOptions,
  type NavigationConfig,
} from '@enjoys/react-chatbot-plugin';
import { BadgeCheck, Bug, CalendarDays, FileSignature, Headset, House, Inbox, MessageCircle, RefreshCw, Users } from 'lucide-react';
import { AirSendMark } from '@/components/brand/AirSendLogo';
import { useSession } from '@/components/providers/SessionProvider';
import { isLoginPath } from '@/constants';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { useComposeStore } from '@/stores';
import { buildSupportFlow, supportFallback, SUPPORT_GREETING } from './support-flow';
import { supportActions, type SupportUser } from './support-forms';
import { supportKeywords } from './support-knowledge';
import { SUPPORT_CSS, supportCssVars, supportPalette, supportStyle, supportTheme } from './support-theme';

/**
 * AirSend's help & support chat (the airsend-mail-client one, for the IMAP web
 * app): once signed in, a launcher bottom right opens a window with a Home
 * screen, past conversations, topic answers and forms that email support from
 * the signed-in account. It follows the app's theme, accent colour and font,
 * and shows AirSend's logo.
 */

const BOT_NAME = 'AirSend Support';
const REPLY_TIME = 'We usually reply within a day';

/** Every answer links into this app; the chat keeps only these links clickable. */
const MARKDOWN: MarkdownOptions =
  typeof window === 'undefined'
    ? {}
    : { allowedDomains: [window.location.hostname], allowHttp: window.location.protocol === 'http:' };

const icon = (node: ReactNode) => (
  <span className="flex items-center [&_svg]:size-5" aria-hidden>
    {node}
  </span>
);

const ACTIONS: HomeScreenAction[] = [
  { id: 'accounts', label: 'Add a mail account', description: 'IMAP/SMTP, Gmail & Outlook app passwords', icon: icon(<Inbox />), stepId: 'accounts' },
  { id: 'sync', label: 'Sync & missing mail', icon: icon(<RefreshCw />), stepId: 'sync' },
  { id: 'signatures', label: 'Signatures', description: 'Write or paste one', icon: icon(<FileSignature />), stepId: 'signatures' },
  { id: 'calendar', label: 'Calendar & CalDAV', icon: icon(<CalendarDays />), stepId: 'calendar' },
  { id: 'contacts', label: 'Contacts & CardDAV', icon: icon(<Users />), stepId: 'contacts' },
  { id: 'verified', label: 'The verified tick', description: 'What DMARC pass means', icon: icon(<BadgeCheck />), stepId: 'verified' },
  { id: 'bug', label: 'Report a bug', icon: icon(<Bug />), stepId: 'bug' },
  { id: 'contact', label: 'Contact support', description: REPLY_TIME, icon: icon(<Headset />), stepId: 'contact' },
];

const NAVIGATION: NavigationConfig = {
  defaultTab: 'home',
  tabs: [
    { id: 'home', label: 'Home', icon: icon(<House />) },
    { id: 'messages', label: 'Messages', icon: icon(<MessageCircle />) },
  ],
};

/** A failing help widget must never take the app down: it just disappears. */
class SupportChatBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error('Support chat failed:', error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function SupportChat() {
  const { isAuthenticated } = useSession();
  const pathname = usePathname() ?? '';
  // Hidden while writing a message: the launcher sat on the compose window's Send button.
  const composing = useComposeStore((s) => s.isOpen && !s.isMinimized);
  if (!isAuthenticated || isLoginPath(pathname) || composing) return null;
  return (
    <SupportChatBoundary>
      <div className="support-chat">
        <SupportChatWidget />
      </div>
    </SupportChatBoundary>
  );
}

function SupportChatWidget() {
  const { account, user: sessionUser } = useSession();
  const { isDark, preset, accentTokens } = useResolvedTheme();
  const email = account?.email ?? '';
  const name = sessionUser?.display_name || account?.displayName || '';
  const user = useMemo<SupportUser>(() => ({ name, email }), [name, email]);

  const flow = useMemo(() => buildSupportFlow(user), [user]);
  const actions = useMemo(() => supportActions(user), [user]);
  const keywords = useMemo(() => supportKeywords(), []);
  const palette = useMemo(
    () => supportPalette(preset, isDark, accentTokens.hex, accentTokens.contrast),
    [preset, isDark, accentTokens.hex, accentTokens.contrast]
  );
  const theme = useMemo(() => supportTheme(palette), [palette]);
  const style = useMemo(() => supportStyle(palette), [palette]);
  const cssVars = useMemo(() => supportCssVars(palette), [palette]);

  const home = useMemo<HomeScreenConfig>(
    () => ({
      logo: (
        <span className="inline-flex items-center gap-2 text-[var(--cb-ink)]">
          <AirSendMark className="w-6 h-6" />
          <span className="font-semibold tracking-tight">AirSend</span>
        </span>
      ),
      // A light wash of the accent at the top, then the theme's own surface.
      background: `linear-gradient(180deg, ${palette.accent}${isDark ? '1a' : '14'} 0%, ${palette.surface} 42%)`,
      greeting: name ? `Hi ${name.split(' ')[0]} 👋` : 'Hi there 👋',
      tagline: 'How can we help?',
      actions: ACTIONS,
      cta: { label: 'Ask a question' },
    }),
    [name, isDark, palette.accent, palette.surface]
  );

  // Past conversations, per mail account.
  const conversations = useMemo<ConversationsConfig>(
    () => ({
      persist: `airsend_support_chat:conversations:${email || 'guest'}`,
      allowDelete: true,
      title: 'Messages',
      newLabel: 'New conversation',
      emptyText: 'No conversations yet. Start one, or pick a topic on Home.',
    }),
    [email]
  );

  return (
    <div style={cssVars} data-theme={isDark ? 'dark' : 'light'}>
      <style>{SUPPORT_CSS}</style>
      <ChatBot
        // Another account starts its own conversation with its details.
        key={email || 'guest'}
        flow={flow}
        homeScreen={home}
        navigation={NAVIGATION}
        actionHandlers={actions}
        conversations={conversations}
        keywords={keywords}
        greetingResponse={SUPPORT_GREETING}
        fallbackMessage={supportFallback}
        botAvatar={<AirSendMark className="w-full h-full" />}
        launcherIcon={<AirSendMark className="w-full h-full rounded-none" />}
        markdown={MARKDOWN}
        enableSearch
        enableEmoji
        typingDelay={400}
        position="bottom-right"
        zIndex={45}
        theme={theme}
        style={style}
        inputPlaceholder="Type a message…"
        customizeChat={{
          header: {
            config: {
              title: BOT_NAME,
              subtitle: REPLY_TIME,
              // A URL, so no CSS invert: the logo's light-on-dark copy in dark mode.
              avatar: isDark ? '/airsend-logo-dark.svg' : 'https://airsend.in/logo.svg',
              showClose: true,
              showMinimize: true,
              showRestart: true,
            },
          },
          branding: {
            config: {
              poweredBy: 'Enjoys ChatBot',
              poweredByUrl: 'https://github.com/enjoys-in/react-chatbot-plugin',
              showBranding: true,
            },
          },
        }}
      />
    </div>
  );
}
