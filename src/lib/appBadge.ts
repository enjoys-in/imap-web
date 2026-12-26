const COUNT_PREFIX = /^\(\d+\+?\)\s+/;
const MAX_SHOWN = 999;

type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/** "(3) Inbox — AirSend" for a count, the plain title for zero. */
export function titleWithUnreadCount(title: string, count: number): string {
  const base = title.replace(COUNT_PREFIX, '');
  if (count <= 0) return base;
  return `(${count > MAX_SHOWN ? `${MAX_SHOWN}+` : count}) ${base}`;
}

export function supportsAppBadge(): boolean {
  return typeof navigator !== 'undefined' && typeof (navigator as BadgeNavigator).setAppBadge === 'function';
}

/** Sets or clears the installed-app icon badge where the browser supports it. */
export function setAppBadge(count: number): void {
  if (!supportsAppBadge()) return;
  const nav = navigator as BadgeNavigator;
  const run = count > 0 ? nav.setAppBadge?.(count) : nav.clearAppBadge?.();
  void run?.catch(() => undefined);
}
