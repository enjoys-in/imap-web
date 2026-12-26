import { getInboxTabs, putInboxTabs } from '@/lib/api/handlers/inboxTabs';
import { EMPTY_TAB_SETTINGS, mergeTabSettings, validTabSettings, type InboxTabSettings } from '@/lib/inboxTabs';
import { readPersisted, writePersisted } from '@/lib/storage/persisted';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';

interface SyncMeta {
  accountId: string | null;
  linked: boolean;
  dirty: boolean;
}

const META_KEY = 'airsend_inbox_tabs_sync_v1';
const PUSH_DELAY_MS = 1000;
const NO_META: SyncMeta = { accountId: null, linked: false, dirty: false };

let activeAccount: string | null = null;
let generation = 0;
let applying = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let unsubscribers: (() => void)[] = [];

const readMeta = (): SyncMeta => readPersisted<SyncMeta>(META_KEY, NO_META);
const patchMeta = (patch: Partial<SyncMeta>): void => writePersisted(META_KEY, { ...readMeta(), ...patch });
const isSame = (a: InboxTabSettings, b: InboxTabSettings): boolean => JSON.stringify(a) === JSON.stringify(b);

function snapshot(): InboxTabSettings {
  const { customTabs, senderOverrides, showTags } = useInboxWorkflowStore.getState();
  return validTabSettings({ customTabs, senderRules: senderOverrides, showTags });
}

function apply(settings: InboxTabSettings): void {
  if (isSame(settings, snapshot())) return;
  applying = true;
  try {
    useInboxWorkflowStore.getState().replaceTabSettings(settings);
  } finally {
    applying = false;
  }
}

async function push(accountId: string, keepalive = false): Promise<void> {
  const sent = snapshot();
  try {
    await putInboxTabs(sent, { accountId, keepalive });
  } catch {
    return;
  }
  if (readMeta().accountId === accountId && isSame(sent, snapshot())) patchMeta({ dirty: false });
}

async function pull(accountId: string): Promise<void> {
  const run = generation;
  let saved: InboxTabSettings | null;
  try {
    saved = await getInboxTabs(accountId);
  } catch {
    return;
  }
  if (run !== generation) return;
  const { linked, dirty } = readMeta();
  if (linked) {
    if (saved && !dirty) apply(validTabSettings(saved));
    return;
  }
  const merged = saved ? mergeTabSettings(snapshot(), saved) : snapshot();
  apply(merged);
  const needsPush = !isSame(merged, saved ? validTabSettings(saved) : EMPTY_TAB_SETTINGS);
  patchMeta({ accountId, linked: true, dirty: needsPush });
  if (needsPush) await push(accountId);
}

function sync(accountId: string): Promise<void> {
  const { linked, dirty } = readMeta();
  return linked && dirty ? push(accountId) : pull(accountId);
}

function schedule(accountId: string): void {
  patchMeta({ dirty: true });
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void sync(accountId);
  }, PUSH_DELAY_MS);
}

function flush(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  const { accountId, linked, dirty } = readMeta();
  if (activeAccount && accountId === activeAccount && linked && dirty) void push(activeAccount, true);
}

function syncWhenVisible(): void {
  if (activeAccount && document.visibilityState === 'visible' && !timer) void sync(activeAccount);
}

export function stopInboxTabsSync(): void {
  flush();
  generation += 1;
  activeAccount = null;
  unsubscribers.forEach((off) => off());
  unsubscribers = [];
}

export function startInboxTabsSync(accountId: string): void {
  stopInboxTabsSync();
  activeAccount = accountId;
  const owner = readMeta().accountId;
  if (owner && owner !== accountId) {
    apply(EMPTY_TAB_SETTINGS);
    writePersisted(META_KEY, { ...NO_META, accountId });
  }

  document.addEventListener('visibilitychange', syncWhenVisible);
  window.addEventListener('pagehide', flush);
  unsubscribers = [
    () => document.removeEventListener('visibilitychange', syncWhenVisible),
    () => window.removeEventListener('pagehide', flush),
    useInboxWorkflowStore.subscribe((state, previous) => {
      const changed =
        state.customTabs !== previous.customTabs ||
        state.senderOverrides !== previous.senderOverrides ||
        state.showTags !== previous.showTags;
      if (changed && !applying) schedule(accountId);
    }),
  ];
  void sync(accountId);
}
