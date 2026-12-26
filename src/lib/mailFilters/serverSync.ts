import {
  getFilterSection,
  getFilterSettings,
  putFilterSection,
  type FilterSection,
  type FilterSectionData,
} from '@/lib/api/handlers/mailFilters';
import { useContactsStore } from '@/stores/useContactsStore';
import { settingsOf, useJunkFilterStore } from '@/stores/useJunkFilterStore';
import { useMailRulesStore } from '@/stores/useMailRulesStore';
import { useMutedThreadsStore } from '@/stores/useMutedThreadsStore';
import { useSenderScreenerStore } from '@/stores/useSenderScreenerStore';
import { useServerFilteringStore } from '@/stores/useServerFilteringStore';

/**
 * Keeps the rules, junk lists, screener and muted conversations in step
 * with the account's copy on imap-api, which applies them to new mail even
 * when no tab is open. localStorage stays the offline cache: on sign-in the
 * server copy wins, and a section the server never saved is uploaded once.
 */

const PUSH_DELAY_MS = 1000;
const SECTIONS: FilterSection[] = ['rules', 'junk', 'screener', 'muted'];

let applying = false;
let generation = 0;
let unsubscribers: (() => void)[] = [];
const timers = new Map<FilterSection, ReturnType<typeof setTimeout>>();
const lastSent = new Map<FilterSection, string>();

function snapshot<S extends FilterSection>(section: S): FilterSectionData[S] {
  switch (section) {
    case 'rules':
      return useMailRulesStore.getState().rules as FilterSectionData[S];
    case 'junk': {
      const junk = settingsOf(useJunkFilterStore.getState());
      const trustedAddresses = junk.trustContacts
        ? [...new Set(useContactsStore.getState().contacts.map((c) => c.email.trim().toLowerCase()).filter(Boolean))]
        : [];
      return { ...junk, trustedAddresses } as FilterSectionData[S];
    }
    case 'screener': {
      const { enabled, queue, decided } = useSenderScreenerStore.getState();
      return { enabled, queue, decided } as FilterSectionData[S];
    }
    default:
      return useMutedThreadsStore.getState().threads as FilterSectionData[S];
  }
}

/** Writes server data into a store without echoing it back as a change. */
function apply<S extends FilterSection>(section: S, data: FilterSectionData[S]): void {
  applying = true;
  try {
    if (section === 'rules') useMailRulesStore.getState().replaceRules(data as FilterSectionData['rules']);
    if (section === 'junk') useJunkFilterStore.getState().replaceAll(data as FilterSectionData['junk']);
    if (section === 'screener') useSenderScreenerStore.getState().replaceAll(data as FilterSectionData['screener']);
    if (section === 'muted') useMutedThreadsStore.getState().replaceThreads(data as FilterSectionData['muted']);
  } finally {
    applying = false;
  }
  lastSent.set(section, JSON.stringify(snapshot(section)));
}

async function push(section: FilterSection, run: number, options?: { keepalive: boolean }): Promise<void> {
  const data = snapshot(section);
  const body = JSON.stringify(data);
  if (lastSent.get(section) === body) return;
  try {
    const saved = await putFilterSection(section, data, options);
    if (run !== generation) return;
    lastSent.set(section, body);
    // The server may have added mail it held meanwhile.
    if (section === 'screener' && saved) apply('screener', saved as FilterSectionData['screener']);
  } catch {
    // Kept locally; the next change retries.
  }
}

function schedule(section: FilterSection): void {
  if (applying) return;
  const run = generation;
  clearTimeout(timers.get(section));
  timers.set(
    section,
    setTimeout(() => {
      timers.delete(section);
      void push(section, run);
    }, PUSH_DELAY_MS)
  );
}

function flushPending(): void {
  for (const [section, timer] of timers) {
    clearTimeout(timer);
    void push(section, generation, { keepalive: true });
  }
  timers.clear();
}

async function refreshRules(): Promise<void> {
  const isSaved = lastSent.get('rules') === JSON.stringify(snapshot('rules'));
  if (document.visibilityState !== 'visible' || timers.has('rules') || !isSaved) return;
  const run = generation;
  const rules = await getFilterSection('rules');
  if (rules && run === generation && !timers.has('rules')) apply('rules', rules);
}

export function stopFilterSync(): void {
  flushPending();
  generation += 1;
  unsubscribers.forEach((off) => off());
  unsubscribers = [];
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
  lastSent.clear();
  useServerFilteringStore.getState().setStatus(null);
}

/** Loads the account's filters from the server and keeps pushing local changes. */
export async function startFilterSync(): Promise<void> {
  stopFilterSync();
  const run = generation;
  const remote = await getFilterSettings();
  if (run !== generation || !remote) return;

  for (const section of SECTIONS) {
    const data = remote[section];
    if (data !== null) apply(section, data as FilterSectionData[typeof section]);
    else schedule(section);
  }
  useServerFilteringStore.getState().setStatus(remote.serverFiltering);

  window.addEventListener('pagehide', flushPending);
  document.addEventListener('visibilitychange', refreshRules);
  unsubscribers = [
    () => window.removeEventListener('pagehide', flushPending),
    () => document.removeEventListener('visibilitychange', refreshRules),
    useMailRulesStore.subscribe(() => schedule('rules')),
    useJunkFilterStore.subscribe(() => schedule('junk')),
    useSenderScreenerStore.subscribe(() => schedule('screener')),
    useMutedThreadsStore.subscribe(() => schedule('muted')),
    useContactsStore.subscribe((state, previous) => {
      if (state.contacts !== previous.contacts && useJunkFilterStore.getState().trustContacts) schedule('junk');
    }),
  ];
}

/** Picks up senders the server's screener held (it runs on the server now). */
export async function refreshScreenerFromServer(): Promise<void> {
  if (!useServerFilteringStore.getState().status?.enabled || timers.has('screener')) return;
  const run = generation;
  const screener = await getFilterSection('screener');
  if (screener && run === generation && !timers.has('screener')) apply('screener', screener);
}
