'use client';

import { create } from 'zustand';

export interface EmailRuleItem {
  id: string;
  name: string;
  condition: string;
  action: string;
  enabled: boolean;
  accountId?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  color: string;
  shortcut?: string;
}

export interface RichSignature {
  id: string;
  name: string;
  html: string;
  text: string;
  accountId?: string;
}

export interface SendAsAlias {
  id: string;
  displayName: string;
  email: string;
  accountId: string;
  isDefault?: boolean;
}

const STORAGE_KEY = 'airsend_mail_meta_v1';

const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'cat-blue', name: 'Blue category', color: '#0078d4', shortcut: 'Ctrl+F2' },
  { id: 'cat-green', name: 'Green category', color: '#107c41', shortcut: 'Ctrl+F3' },
  { id: 'cat-orange', name: 'Orange category', color: '#d83b01' },
  { id: 'cat-purple', name: 'Purple category', color: '#5c2d91' },
  { id: 'cat-red', name: 'Red category', color: '#a4262c', shortcut: 'Ctrl+F4' },
  { id: 'cat-yellow', name: 'Yellow category', color: '#ffb900' },
];

interface MailMetaState {
  rules: EmailRuleItem[];
  categories: CategoryItem[];
  signatures: RichSignature[];
  defaultNewSigByAccount: Record<string, string>;
  defaultReplySigByAccount: Record<string, string>;
  aliases: SendAsAlias[];
  setRules: (rules: EmailRuleItem[]) => void;
  addRule: (rule: EmailRuleItem) => void;
  toggleRule: (id: string) => void;
  deleteRule: (id: string) => void;
  addCategory: (cat: CategoryItem) => void;
  updateCategory: (id: string, patch: Partial<CategoryItem>) => void;
  deleteCategory: (id: string) => void;
  addSignature: (sig: RichSignature) => void;
  updateSignature: (id: string, patch: Partial<RichSignature>) => void;
  deleteSignature: (id: string) => void;
  setDefaultNewSig: (accountId: string, sigId: string) => void;
  setDefaultReplySig: (accountId: string, sigId: string) => void;
  addAlias: (alias: SendAsAlias) => void;
  deleteAlias: (id: string) => void;
  setDefaultAlias: (id: string) => void;
  replacePreferences: (stored: unknown) => void;
}

type PersistedShape = Pick<
  MailMetaState,
  'rules' | 'categories' | 'signatures' | 'defaultNewSigByAccount' | 'defaultReplySigByAccount' | 'aliases'
>;

type MailMetaPreferences = Omit<PersistedShape, 'rules'>;

export const mailMetaPreferences = (s: MailMetaPreferences): MailMetaPreferences => ({
  categories: s.categories,
  signatures: s.signatures,
  defaultNewSigByAccount: s.defaultNewSigByAccount,
  defaultReplySigByAccount: s.defaultReplySigByAccount,
  aliases: s.aliases,
});

function validPreferences(stored: unknown): MailMetaPreferences {
  const p = (stored && typeof stored === 'object' ? stored : {}) as Partial<MailMetaPreferences>;
  return {
    categories: Array.isArray(p.categories) && p.categories.length ? p.categories : DEFAULT_CATEGORIES,
    signatures: Array.isArray(p.signatures) ? p.signatures : [],
    defaultNewSigByAccount: p.defaultNewSigByAccount || {},
    defaultReplySigByAccount: p.defaultReplySigByAccount || {},
    aliases: Array.isArray(p.aliases) ? p.aliases : [],
  };
}

function load(): PersistedShape {
  const empty: PersistedShape = { rules: [], ...validPreferences(null) };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw);
    return {
      rules: Array.isArray(p.rules) ? p.rules : [],
      ...validPreferences(p),
    };
  } catch {
    return empty;
  }
}

function save(s: MailMetaState) {
  if (typeof window === 'undefined') return;
  try {
    const payload: PersistedShape = {
      rules: s.rules,
      categories: s.categories,
      signatures: s.signatures,
      defaultNewSigByAccount: s.defaultNewSigByAccount,
      defaultReplySigByAccount: s.defaultReplySigByAccount,
      aliases: s.aliases,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {}
}

export const useMailMetaStore = create<MailMetaState>((set) => ({
  ...load(),
  replacePreferences: (stored) => set((s) => {
    const next = validPreferences(stored);
    save({ ...s, ...next });
    return next;
  }),
  setRules: (rules) => set((s) => { const n = { ...s, rules }; save(n); return { rules }; }),
  addRule: (rule) => set((s) => { const rules = [rule, ...s.rules]; const n = { ...s, rules }; save(n); return { rules }; }),
  toggleRule: (id) => set((s) => {
    const rules = s.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
    save({ ...s, rules });
    return { rules };
  }),
  deleteRule: (id) => set((s) => {
    const rules = s.rules.filter((r) => r.id !== id);
    save({ ...s, rules });
    return { rules };
  }),
  addCategory: (cat) => set((s) => {
    const categories = [...s.categories, cat];
    save({ ...s, categories });
    return { categories };
  }),
  updateCategory: (id, patch) => set((s) => {
    const categories = s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c));
    save({ ...s, categories });
    return { categories };
  }),
  deleteCategory: (id) => set((s) => {
    const categories = s.categories.filter((c) => c.id !== id);
    save({ ...s, categories });
    return { categories };
  }),
  addSignature: (sig) => set((s) => {
    const signatures = [...s.signatures, sig];
    save({ ...s, signatures });
    return { signatures };
  }),
  updateSignature: (id, patch) => set((s) => {
    const signatures = s.signatures.map((x) => (x.id === id ? { ...x, ...patch } : x));
    save({ ...s, signatures });
    return { signatures };
  }),
  deleteSignature: (id) => set((s) => {
    const signatures = s.signatures.filter((x) => x.id !== id);
    save({ ...s, signatures });
    return { signatures };
  }),
  setDefaultNewSig: (accountId, sigId) => set((s) => {
    const defaultNewSigByAccount = { ...s.defaultNewSigByAccount, [accountId]: sigId };
    save({ ...s, defaultNewSigByAccount });
    return { defaultNewSigByAccount };
  }),
  setDefaultReplySig: (accountId, sigId) => set((s) => {
    const defaultReplySigByAccount = { ...s.defaultReplySigByAccount, [accountId]: sigId };
    save({ ...s, defaultReplySigByAccount });
    return { defaultReplySigByAccount };
  }),
  addAlias: (alias) => set((s) => {
    const aliases = [...s.aliases, alias];
    save({ ...s, aliases });
    return { aliases };
  }),
  deleteAlias: (id) => set((s) => {
    const aliases = s.aliases.filter((a) => a.id !== id);
    save({ ...s, aliases });
    return { aliases };
  }),
  setDefaultAlias: (id) => set((s) => {
    const target = s.aliases.find((a) => a.id === id);
    const aliases = s.aliases.map((a) =>
      target && a.accountId === target.accountId ? { ...a, isDefault: a.id === id } : a
    );
    save({ ...s, aliases });
    return { aliases };
  }),
}));
