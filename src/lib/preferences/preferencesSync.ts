import {
  getPreferences,
  isRejectedByServer,
  patchPreferences,
  type ServerPreferences,
} from '@/lib/api/handlers/preferences';
import { findSession } from '@/lib/accounts/sessionVault';
import {
  pendingChanges,
  readPreferencesRow,
  recordPreferencesChange,
  updatePreferencesRow,
  watchPreferencesRow,
  type PreferencesRow,
} from '@/lib/idb/preferencesDb';
import { readPersisted, writePersisted } from '@/lib/storage/persisted';
import { useToastStore } from '@/stores/useToastStore';
import { applyPatch, diffPatch, isJsonObject, isSameJson, type JsonObject } from './mergePatch';
import { preferenceSections, type PreferenceSection } from './sections';

export interface PreferencesAccount {
  email: string;
  accountId: string;
}

const OWNER_KEY = 'airsend_preferences_owner';
const PUSH_DELAY_MS = 700;
const FIRST_RETRY_MS = 30_000;
const LAST_RETRY_MS = 5 * 60_000;
const KEEPALIVE_LIMIT = 60_000;

function mergeServerSettings(row: PreferencesRow, server: ServerPreferences): PreferencesRow {
  if (server.revision === 0) {
    const shouldUpload = row.revision === null ? row.uploadIfServerIsEmpty : row.revision > 0;
    return { ...row, revision: 0, synced: shouldUpload ? {} : row.synced };
  }
  if (row.revision !== null && server.revision < row.revision) return row;
  return {
    ...row,
    revision: server.revision,
    synced: server.settings,
    settings: applyPatch(server.settings, pendingChanges(row) ?? {}),
  };
}

class PreferencesSync {
  private readonly sections: PreferenceSection[];
  private readonly cleanups: (() => void)[] = [];
  private known: JsonObject = {};
  private localVersion = 0;
  private writesInProgress = 0;
  private isApplying = false;
  private isStopped = false;
  private isRejected = false;
  private pushTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryMs = FIRST_RETRY_MS;

  constructor(private readonly account: PreferencesAccount) {
    this.sections = preferenceSections(account.accountId);
  }

  async start(): Promise<void> {
    const { email } = this.account;
    const atStart = this.readSections();
    const owner = readPersisted<string | null>(OWNER_KEY, null);
    const isOtherOwner = owner !== null && owner !== email;
    const isSignedOutOwner = isOtherOwner && !findSession({ email: owner });
    const stored = await readPreferencesRow(email).catch(() => undefined);
    if (this.isStopped) return;

    const earlyChanges = diffPatch(atStart, this.readSections());
    if (isSignedOutOwner || (stored && isOtherOwner)) this.applySections((section) => section.write({}));
    this.known = this.readSections();
    const original = this.known;
    this.applySettings(applyPatch(stored?.settings ?? original, earlyChanges ?? {}));
    const current = this.known;
    this.sections.forEach((section) => this.cleanups.push(section.subscribe(() => this.recordChange(section))));

    await updatePreferencesRow(
      email,
      (row) =>
        row ?? {
          email,
          settings: current,
          synced: original,
          revision: null,
          uploadIfServerIsEmpty: !isSignedOutOwner,
          updatedAt: 0,
        }
    );
    if (stored && earlyChanges) await recordPreferencesChange(email, earlyChanges);
    writePersisted(OWNER_KEY, email);
    if (this.isStopped) return;

    this.cleanups.push(watchPreferencesRow(email, (row) => this.onRowChanged(row)));
    this.listen(document, 'visibilitychange', () => this.onVisibilityChanged());
    this.listen(window, 'online', () => void this.pull());
    this.listen(window, 'pagehide', () => void this.push(true));
    await this.pull();
  }

  stop(): void {
    void this.push(true);
    this.isStopped = true;
    if (this.pushTimer) clearTimeout(this.pushTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.cleanups.splice(0).forEach((cleanup) => cleanup());
  }

  async refresh(revision: number): Promise<void> {
    const row = await readPreferencesRow(this.account.email);
    if (row && revision > (row.revision ?? 0)) await this.pull();
  }

  private readSections(): JsonObject {
    return Object.fromEntries(this.sections.map((section) => [section.name, section.read()]));
  }

  private listen(target: EventTarget, type: string, handler: () => void): void {
    target.addEventListener(type, handler);
    this.cleanups.push(() => target.removeEventListener(type, handler));
  }

  private onVisibilityChanged(): void {
    void (document.visibilityState === 'visible' ? this.pull() : this.push(true));
  }

  private onRowChanged(row: PreferencesRow | undefined): void {
    void this.showStoredSettings();
    if (row && row.revision !== null && pendingChanges(row)) this.schedulePush();
  }

  private applySections(apply: (section: PreferenceSection) => void): void {
    this.isApplying = true;
    try {
      this.sections.forEach(apply);
    } finally {
      this.isApplying = false;
    }
  }

  private applySettings(settings: JsonObject): void {
    this.applySections((section) => {
      const data = settings[section.name];
      if (!isJsonObject(data) || isSameJson(this.known[section.name], data)) return;
      section.write(data);
      this.known = { ...this.known, [section.name]: section.read() };
    });
  }

  private recordChange(section: PreferenceSection): void {
    if (this.isApplying || this.isStopped) return;
    const before = this.known[section.name];
    const now = section.read();
    const change = diffPatch(isJsonObject(before) ? before : {}, now);
    if (!change) return;
    this.known = { ...this.known, [section.name]: now };
    this.localVersion += 1;
    this.writesInProgress += 1;
    this.isRejected = false;
    void recordPreferencesChange(this.account.email, { [section.name]: change })
      .catch(() => undefined)
      .finally(() => {
        this.writesInProgress -= 1;
        void this.showStoredSettings();
      });
  }

  private async showStoredSettings(): Promise<void> {
    const version = this.localVersion;
    const row = await readPreferencesRow(this.account.email).catch(() => undefined);
    if (!row || this.isStopped || this.writesInProgress > 0 || version !== this.localVersion) return;
    this.applySettings(row.settings);
  }

  private schedulePush(): void {
    if (this.isRejected || this.isStopped) return;
    if (this.pushTimer) clearTimeout(this.pushTimer);
    this.pushTimer = setTimeout(() => void this.push(), PUSH_DELAY_MS);
  }

  private async exclusively(work: () => Promise<void>): Promise<void> {
    if (!navigator.locks) return work();
    await navigator.locks.request(`airsend-preferences:${this.account.email}`, work);
  }

  private async attempt(work: () => Promise<void>): Promise<void> {
    try {
      await this.exclusively(work);
      this.retryMs = FIRST_RETRY_MS;
    } catch (error) {
      if (this.isStopped) return;
      if (isRejectedByServer(error)) this.reportRejection(error.message);
      else this.scheduleRetry();
    }
  }

  private scheduleRetry(): void {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => void this.pull(), this.retryMs);
    this.retryMs = Math.min(this.retryMs * 2, LAST_RETRY_MS);
  }

  private reportRejection(message: string): void {
    if (this.isRejected) return;
    this.isRejected = true;
    useToastStore.getState().addToast({
      title: 'Settings kept on this device only',
      description: `Your account did not accept them: ${message}`,
      type: 'warning',
    });
  }

  private pull(): Promise<void> {
    if (this.isStopped) return Promise.resolve();
    return this.attempt(() => this.pullNow());
  }

  private async pullNow(): Promise<void> {
    const server = await getPreferences({ accountId: this.account.accountId });
    await updatePreferencesRow(this.account.email, (row) => row && mergeServerSettings(row, server));
  }

  private push(isLeaving = false): Promise<void> {
    if (this.pushTimer) clearTimeout(this.pushTimer);
    this.pushTimer = null;
    if (this.isStopped) return Promise.resolve();
    return this.attempt(() => this.pushNow(isLeaving));
  }

  private async pushNow(isLeaving: boolean): Promise<void> {
    const { email, accountId } = this.account;
    const row = await readPreferencesRow(email);
    const sent = row && row.revision !== null ? pendingChanges(row) : null;
    if (!row || !sent) return;
    const keepalive = isLeaving && JSON.stringify(sent).length < KEEPALIVE_LIMIT;
    const { revision } = await patchPreferences(sent, { accountId, keepalive });
    const isCurrent = revision <= (row.revision ?? 0) + 1;
    await updatePreferencesRow(
      email,
      (latest) =>
        latest && {
          ...latest,
          synced: applyPatch(latest.synced, sent),
          revision: isCurrent ? revision : latest.revision,
        }
    );
    if (!isCurrent) await this.pullNow();
  }
}

let active: PreferencesSync | null = null;

export function startPreferencesSync(account: PreferencesAccount): () => void {
  const sync = new PreferencesSync(account);
  active = sync;
  void sync.start().catch(() => undefined);
  return () => {
    sync.stop();
    if (active === sync) active = null;
  };
}

export function refreshPreferences(revision: number): void {
  void active?.refresh(revision).catch(() => undefined);
}
