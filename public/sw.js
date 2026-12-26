const ICON = '/icons/icon-192.png';
const SHELL_CACHE = 'airsend-shell-v1';
const SHELL_URLS = ['/mail', '/calendar', '/people', '/manifest.json', '/icon.svg', '/icons/icon-192.png'];
const PREFS_CACHE = 'airsend-prefs';
const BACKGROUND_SYNC_TAG = 'airsend-mail-refresh';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_URLS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      // Only old shell versions: attachment, image and prefs caches belong to the page.
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('airsend-shell-') && k !== SHELL_CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/jmap/') ||
    req.headers.get('accept')?.includes('text/event-stream')
  ) {
    return;
  }

  // Static assets: stale-while-revalidate
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.css')
  ) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const fetched = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      })
    );
    return;
  }

  // Navigations: network-first with shell fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => (await caches.match(req)) || (await caches.match('/mail')))
    );
  }
});

function readPayload(event) {
  if (!event.data) return null;
  try {
    return event.data.json();
  } catch {
    return { title: 'AirSend', body: event.data.text() };
  }
}

function sameOriginUrl(value) {
  try {
    const url = new URL(value || '/', self.location.origin);
    return url.origin === self.location.origin ? url.href : new URL('/', self.location.origin).href;
  } catch {
    return new URL('/', self.location.origin).href;
  }
}

async function readPref(key) {
  try {
    const hit = await caches.open(PREFS_CACHE).then((cache) => cache.match(`/__airsend/prefs/${key}`));
    return hit ? await hit.json() : null;
  } catch {
    return null;
  }
}

function toMinutes(hhmm) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** Mirrors src/lib/notifications/quietHours.ts isWithinQuietHours. */
function inQuietHours(schedule, now) {
  if (!schedule || !schedule.enabled || !Array.isArray(schedule.days) || schedule.days.length === 0) return false;
  const start = toMinutes(schedule.start);
  const end = toMinutes(schedule.end);
  if (start === null || end === null) return false;
  const minute = now.getHours() * 60 + now.getMinutes();
  const today = now.getDay();
  const yesterday = (today + 6) % 7;
  const on = (day) => schedule.days.includes(day);
  if (start === end) return on(today);
  if (start < end) return on(today) && minute >= start && minute < end;
  return (on(today) && minute >= start) || (on(yesterday) && minute < end);
}

async function showPush(payload) {
  const options = {
    body: payload.body || '',
    icon: ICON,
    badge: ICON,
    data: payload.data || {},
  };
  if (payload.tag) {
    options.tag = payload.tag;
    options.renotify = true;
  }
  // Browsers require every push to show something, so quiet hours collapse
  // mail into one silent notification instead of dropping it.
  if (inQuietHours(await readPref('quiet-hours'), new Date())) {
    return self.registration.showNotification('AirSend', {
      ...options,
      body: 'New mail arrived during quiet hours',
      tag: 'airsend-quiet-hours',
      renotify: false,
      silent: true,
    });
  }
  return self.registration.showNotification(String(payload.title), options);
}

self.addEventListener('push', (event) => {
  const payload = readPayload(event);
  if (!payload || !payload.title) return;
  event.waitUntil(showPush(payload));
});

// Settings → Offline → background sync (installed apps only): refresh the
// cached app shell and ask any open AirSend window to sync mail.
self.addEventListener('periodicsync', (event) => {
  if (event.tag !== BACKGROUND_SYNC_TAG) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await cache.addAll(SHELL_URLS).catch(() => undefined);
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) client.postMessage({ type: 'airsend:background-sync' });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const action = event.action || 'open';

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (open) {
        if (action === 'open') {
          await open.focus();
          open.postMessage({ type: 'airsend:open-mail', folder: data.folder, uid: data.uid });
        } else {
          open.postMessage({
            type: 'airsend:notification-action',
            action,
            folder: data.folder,
            uid: data.uid,
          });
        }
        return;
      }
      await self.clients.openWindow(sameOriginUrl(data.url));
    })()
  );
});
