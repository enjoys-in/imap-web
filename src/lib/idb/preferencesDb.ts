import Dexie, { liveQuery, type Table } from 'dexie';
import { applyPatch, diffPatch, type JsonObject } from '@/lib/preferences/mergePatch';

export interface PreferencesRow {
  email: string;
  settings: JsonObject;
  synced: JsonObject;
  revision: number | null;
  uploadIfServerIsEmpty: boolean;
  updatedAt: number;
}

class PreferencesDb extends Dexie {
  preferences!: Table<PreferencesRow, string>;

  constructor() {
    super('airsend-preferences');
    this.version(1).stores({ preferences: 'email' });
  }
}

export const pendingChanges = (row: PreferencesRow): JsonObject | null => diffPatch(row.synced, row.settings);

type RowUpdate = (row: PreferencesRow | undefined) => PreferencesRow | undefined;

let database: Promise<PreferencesDb | null> | null = null;
const memoryRows = new Map<string, PreferencesRow>();
const memoryWatchers = new Set<() => void>();

function openDatabase(): Promise<PreferencesDb | null> {
  database ??= (async () => {
    if (typeof indexedDB === 'undefined') return null;
    const db = new PreferencesDb();
    try {
      await db.open();
      return db;
    } catch {
      return null;
    }
  })();
  return database;
}

export async function readPreferencesRow(email: string): Promise<PreferencesRow | undefined> {
  const db = await openDatabase();
  return db ? db.preferences.get(email) : memoryRows.get(email);
}

export async function updatePreferencesRow(email: string, update: RowUpdate): Promise<PreferencesRow | undefined> {
  const db = await openDatabase();
  if (db) {
    return db.transaction('rw', db.preferences, async () => {
      const current = await db.preferences.get(email);
      const next = update(current);
      if (next && next !== current) await db.preferences.put({ ...next, updatedAt: Date.now() });
      return next;
    });
  }
  const next = update(memoryRows.get(email));
  if (next) memoryRows.set(email, next);
  memoryWatchers.forEach((notify) => notify());
  return next;
}

export function recordPreferencesChange(email: string, change: JsonObject): Promise<PreferencesRow | undefined> {
  return updatePreferencesRow(email, (row) => row && { ...row, settings: applyPatch(row.settings, change) });
}

export function watchPreferencesRow(email: string, onChange: (row: PreferencesRow | undefined) => void): () => void {
  let closed = false;
  let unsubscribe: () => void = () => undefined;
  void openDatabase().then((db) => {
    if (closed) return;
    if (db) {
      const subscription = liveQuery(() => db.preferences.get(email)).subscribe({ next: onChange });
      unsubscribe = () => subscription.unsubscribe();
      return;
    }
    const notify = () => onChange(memoryRows.get(email));
    memoryWatchers.add(notify);
    unsubscribe = () => memoryWatchers.delete(notify);
  });
  return () => {
    closed = true;
    unsubscribe();
  };
}
