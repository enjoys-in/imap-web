import { create } from 'zustand';
import { MailMessageMetadata } from '@/types';
import { emailsApi, foldersApi } from '@/lib/api';
import {
  saveCachedEmails,
  deleteCachedEmails,
  patchCachedEmail,
  invalidateFolderSync,
  clearFolderCache,
  shiftFolderSyncTotal,
} from '@/lib/idb/mailCacheDb';
import { loadFolderEmails, loadMoreFolderEmails, newestFirst, refreshFolderEmails } from '@/lib/mailSync';
import { withoutSnoozed } from '@/lib/snoozeFilter';
import type { MutationResult } from '@/lib/api/handlers/messageRequest';
import { isServerMessageId, messageKey } from '@/lib/messageKey';
import { setInboxQuota } from '@/lib/queryClientRef';
import { holdRemoval, settleRemoval } from '@/lib/pendingRemovals';
import { holdRead, settleRead } from '@/lib/pendingReads';
import { getOpenMailSession } from '@/lib/storage/mailSessionStorage';
import { getRegisteredFolder } from '@/lib/folders';
import { mergeSearchResults, resolveSearchFolders } from '@/lib/search/searchScope';
import { hasSearchCriteria } from '@/lib/searchParser';
import { changeRows, dropRows, findRow, refKey, refKeys, refsForIds, rowsForRefs, type MessageRef } from '@/lib/mailRows';
import { accountDefaultSort } from '@/lib/accountSortDefaults';
import { useGeneralSettingsStore } from './useGeneralSettingsStore';
import { useFolderStore } from './useFolderStore';
import { useToastStore } from './useToastStore';
import { useMailMetaStore } from './useMailMetaStore';
import { categoryKeywordsOf, resolveCategoryKeyword } from '@/lib/categories';
import { PINNED_KEYWORD } from '@/lib/pinned';
import { IMPORTANT_KEYWORD, isImportant } from '@/lib/important';
import { broadcastCrossTab, CROSSTAB_EVENTS } from '@/lib/broadcast/crossTabChannel';

export type MailFilterTab = 'all' | 'unread' | 'flagged' | 'attachments' | 'pinned';
export type MailSortField = 'date' | 'from' | 'subject' | 'size';
export type MailSortDirection = 'desc' | 'asc';

interface MailState {
  selectedAccountId: string;
  selectedAccountIndex: number;
  selectedFolderId: string;
  selectedMailId: string | null;
  selectedMailFolderId: string | null;
  filterTab: MailFilterTab;
  sortField: MailSortField;
  sortDirection: MailSortDirection;
  searchQuery: string;
  isSearchingServer: boolean;
  serverSearchResults: MailMessageMetadata[] | null;
  serverSearchQuery: string | null;
  selectedIds: string[];
  localEmails: MailMessageMetadata[];
  isLoadingEmails: boolean;
  /** Folder whose first load finished (success or failure); empty states wait for it. */
  loadedFolderId: string | null;
  /** Why the last folder load failed, if it did. */
  emailsError: string | null;
  emailPage: number;
  hasMoreEmails: boolean;
  isLoadingMore: boolean;
  lastSnapshot: MailMessageMetadata[] | null;

  fetchEmails: (folderId?: string, accountId?: string, options?: { force?: boolean }) => Promise<void>;
  refreshFolder: (folderId: string, options?: { stored?: boolean }) => Promise<void>;
  applyMessageFlags: (folderId: string, emailId: string, patch: Partial<MailMessageMetadata>) => void;
  removeEmailFromFolder: (folderId: string, emailId: string) => void;
  loadMoreEmails: () => Promise<void>;
  setSortConfig: (field: MailSortField, direction: MailSortDirection) => void;
  setLocalEmails: (emails: MailMessageMetadata[]) => void;
  addOrSelectEmail: (email: MailMessageMetadata) => void;
  setSelectedAccount: (id: string) => void;
  setSelectedAccountIndex: (index: number) => void;
  setSelectedFolder: (id: string) => void;
  setSelectedMail: (id: string | null, folderId?: string) => void;
  setFilterTab: (tab: MailFilterTab) => void;
  setSearchQuery: (query: string) => void;
  executeServerSearch: (query: string, folderId?: string) => Promise<void>;
  runSearch: (query: string) => void;
  clearSearch: () => void;
  toggleSelectId: (id: string) => void;
  selectAllIds: (ids: string[]) => void;
  clearSelectedIds: () => void;
  toggleFlag: (id: string, folderId?: string) => void;
  togglePin: (id: string, folderId?: string) => void;
  markAsRead: (id: string, isRead?: boolean, folderId?: string) => void;
  /** Marks messages the user opened as read; ones already read are left alone. */
  markOpened: (refs: MessageRef[]) => void;
  markFolderAsRead: (folderId: string) => Promise<boolean>;
  emptyFolder: (folderId: string) => Promise<{ success: boolean; message: string }>;
  deleteEmail: (id: string, folderId?: string, options?: { permanent?: boolean }) => void;
  moveEmailToFolder: (emailId: string, folderId: string, sourceFolderId?: string) => void;
  copyEmailToFolder: (emailId: string, folderId: string, sourceFolderId?: string) => Promise<boolean>;
  categorizeEmail: (emailId: string, category: string | null, folderId?: string) => void;
  snoozeEmail: (id: string, folderId?: string) => void;
  bulkDelete: (options?: { permanent?: boolean }, targets?: MessageRef[]) => void;
  bulkMarkAsRead: (isRead: boolean, targets?: MessageRef[]) => void;
  bulkMoveToFolder: (folderId: string, targets?: MessageRef[]) => void;
  bulkToggleFlag: (isFlagged: boolean, targets?: MessageRef[]) => void;
  markImportant: (important: boolean, targets: MessageRef[]) => void;
  undoLastAction: () => boolean;
}

function getInitialState() {
  let initialFolder = '';
  let initialMailId: string | null = null;

  if (typeof window !== 'undefined') {
    const saved = getOpenMailSession(0);
    if (saved) {
      if (saved.folderId) initialFolder = saved.folderId;
      if (saved.mailId) initialMailId = saved.mailId;
    }
  }

  return {
    selectedAccountId: '',
    selectedAccountIndex: 0,
    selectedFolderId: initialFolder,
    selectedMailId: initialMailId,
    localEmails: [] as MailMessageMetadata[],
    isLoadingEmails: false,
  };
}

const initialState = getInitialState();

let latestFetchId = 0;

/** Reverts the latest read / flag / category / pin change, here and on the server. */
let revertLastChange: (() => void) | null = null;
let sameAction = false;

/** Changes made in one go (e.g. pinning a selection) are undone together. */
function rememberUndo(revert: () => void): void {
  const earlier = sameAction ? revertLastChange : null;
  revertLastChange = earlier
    ? () => {
        earlier();
        revert();
      }
    : revert;
  sameAction = true;
  queueMicrotask(() => {
    sameAction = false;
  });
}

let suppressPersist = false;
function quietly(update: () => void): void {
  suppressPersist = true;
  try {
    update();
  } finally {
    suppressPersist = false;
  }
}

const REPEAT_SEARCH_MS = 15_000;

let activeSearch: { key: string; controller: AbortController } | null = null;
let lastSearch: { key: string; at: number } | null = null;

function cancelSearch(): void {
  activeSearch?.controller.abort();
  activeSearch = null;
}

export const useMailStore = create<MailState>((set, get) => ({
  selectedAccountId: initialState.selectedAccountId,
  selectedAccountIndex: initialState.selectedAccountIndex,
  selectedFolderId: initialState.selectedFolderId,
  selectedMailId: initialState.selectedMailId,
  selectedMailFolderId: null,
  filterTab: 'all',
  sortField: 'date',
  sortDirection: 'desc',
  searchQuery: '',
  isSearchingServer: false,
  serverSearchResults: null,
  serverSearchQuery: null,
  selectedIds: [],
  localEmails: initialState.localEmails,
  isLoadingEmails: false,
  loadedFolderId: null,
  emailsError: null,
  emailPage: 1,
  hasMoreEmails: true,
  isLoadingMore: false,
  lastSnapshot: null,

  setSortConfig: (field, direction) => set({ sortField: field, sortDirection: direction }),

  fetchEmails: async (folderId, accountId, options) => {
    const fId = folderId || get().selectedFolderId;
    const aId = accountId || get().selectedAccountId || '';
    const folder = getRegisteredFolder(fId);
    if (!fId || !folder) return;

    const requestId = ++latestFetchId;
    set((state) => ({
      isLoadingEmails: true,
      emailsError: null,
      loadedFolderId: state.loadedFolderId === fId ? fId : null,
    }));
    try {
      const result = await loadFolderEmails(folder, aId || undefined, { force: options?.force });
      if (requestId !== latestFetchId) return;
      quietly(() =>
        set({
          localEmails: withoutSnoozed(result.emails),
          emailPage: result.pagesLoaded,
          hasMoreEmails: result.hasMore,
          isLoadingEmails: false,
          loadedFolderId: fId,
        })
      );
    } catch (error) {
      if (requestId !== latestFetchId) return;
      set({
        isLoadingEmails: false,
        loadedFolderId: fId,
        emailsError: error instanceof Error && error.message ? error.message : 'Could not load this folder.',
      });
    }
  },

  loadMoreEmails: async () => {
    if (get().isLoadingMore || !get().hasMoreEmails) return;
    const nextPage = get().emailPage + 1;
    const fId = get().selectedFolderId;
    const aId = get().selectedAccountId || '';
    const folder = getRegisteredFolder(fId);
    if (!folder) return;
    set({ isLoadingMore: true });
    try {
      const { fresh, hasMore } = await loadMoreFolderEmails(folder, aId || undefined, nextPage);
      if (get().selectedFolderId !== fId || get().selectedAccountId !== aId) {
        set({ isLoadingMore: false });
        return;
      }
      const current = get().localEmails;
      const currentIds = new Set(current.map((e) => e.id));
      const merged = [...current, ...withoutSnoozed(fresh).filter((e) => !currentIds.has(e.id))];
      quietly(() =>
        set({ localEmails: merged, emailPage: nextPage, hasMoreEmails: hasMore, isLoadingMore: false })
      );
    } catch {
      set({ isLoadingMore: false });
    }
  },

  refreshFolder: async (folderId, options) => {
    const folder = getRegisteredFolder(folderId);
    if (!folder) return;
    try {
      const result = await refreshFolderEmails(folder, folder.accountId || undefined, options);
      if (get().selectedFolderId === folderId) {
        quietly(() =>
          set({ localEmails: withoutSnoozed(result.emails), emailPage: result.pagesLoaded, hasMoreEmails: result.hasMore })
        );
      }
    } catch {
    }
  },

  applyMessageFlags: (folderId, emailId, patch) => {
    void patchCachedEmail(folderId, emailId, patch);
    quietly(() =>
      set((s) => ({
        ...changeRows(s, refKeys([{ id: emailId, folderId }]), (m) => ({ ...m, ...patch })),
      }))
    );
  },

  removeEmailFromFolder: (folderId, emailId) => {
    void deleteCachedEmails(folderId, [emailId]);
    set((s) => ({
      ...dropRows(s, refKeys([{ id: emailId, folderId }])),
      selectedMailId: s.selectedMailId === emailId ? null : s.selectedMailId,
    }));
  },

  setLocalEmails: (localEmails) => set({ localEmails }),
  addOrSelectEmail: (email) => set((s) => ({
    localEmails: s.localEmails.some((e) => refKey(e) === refKey(email)) ? s.localEmails : [email, ...s.localEmails],
    selectedMailId: email.id,
    selectedMailFolderId: email.folderId,
  })),
  setSelectedAccount: (id) => set((s) => {
    if (s.selectedAccountId === id) return s;
    if (!s.selectedAccountId) return { selectedAccountId: id, ...accountDefaultSort(id) };
    return {
      selectedAccountId: id,
      ...accountDefaultSort(id),
      localEmails: [],
      emailPage: 1,
      hasMoreEmails: true,
      selectedMailId: null,
      selectedMailFolderId: null,
      selectedFolderId: '',
      selectedIds: [],
    };
  }),
  setSelectedAccountIndex: (index) => set({ selectedAccountIndex: index }),
  setSelectedFolder: (id) => set((s) => {
    if (s.selectedFolderId === id) return s;
    const folderEmails = s.localEmails.filter((e) => e.folderId === id);
    // Never open a message the user did not pick: opening marks it read.
    const nextMailId = folderEmails.some((e) => e.id === s.selectedMailId) ? s.selectedMailId : null;
    return {
      selectedFolderId: id,
      ...accountDefaultSort(s.selectedAccountId),
      selectedMailId: nextMailId,
      selectedMailFolderId: nextMailId ? id : null,
      selectedIds: [],
      emailPage: 1,
      hasMoreEmails: folderEmails.length >= 25,
    };
  }),
  setSelectedMail: (id, folderId) => {
    const current = findRow(get(), id, folderId);
    const nextFolderId = id ? (current?.folderId ?? folderId ?? null) : null;
    if (
      get().selectedMailId === id &&
      get().selectedMailFolderId === nextFolderId &&
      (!id || current?.isRead)
    ) {
      return;
    }
    set({ selectedMailId: id, selectedMailFolderId: nextFolderId });
    if (current) get().markOpened([current]);
  },
  setFilterTab: (filterTab) => set({ filterTab }),
  setSearchQuery: (searchQuery) => {
    if (!searchQuery.trim()) {
      get().clearSearch();
      return;
    }
    if (activeSearch && !activeSearch.key.startsWith(`${searchQuery.trim()}|`)) {
      cancelSearch();
      set({ isSearchingServer: false });
    }
    const stale = get().serverSearchQuery !== null && get().serverSearchQuery !== searchQuery.trim();
    set(stale ? { searchQuery, serverSearchResults: null, serverSearchQuery: null, selectedIds: [] } : { searchQuery });
  },
  runSearch: (query) => {
    get().setSearchQuery(query);
    void get().executeServerSearch(query);
  },
  clearSearch: () => {
    cancelSearch();
    set({ searchQuery: '', serverSearchResults: null, serverSearchQuery: null, isSearchingServer: false, selectedIds: [] });
  },
  executeServerSearch: async (query: string, folderId?: string) => {
    const q = query.trim();
    if (!hasSearchCriteria(q)) {
      cancelSearch();
      set({ serverSearchResults: null, serverSearchQuery: null, isSearchingServer: false });
      return;
    }
    // An explicit folder wins; otherwise Settings > Search decides (all folders or current, Trash or not).
    const current = get().selectedFolderId || 'INBOX';
    const scope = folderId ? [folderId] : resolveSearchFolders(current, get().selectedAccountId);
    const folders = scope.length ? scope : [current];
    const key = `${q}|${folders.join('|')}`;
    if (activeSearch?.key === key) return;
    const isRepeat = lastSearch?.key === key && Date.now() - lastSearch.at < REPEAT_SEARCH_MS;
    if (isRepeat && get().serverSearchQuery === q) return;
    cancelSearch();
    const search = { key, controller: new AbortController() };
    activeSearch = search;
    set({ isSearchingServer: true });
    try {
      const found = await emailsApi.searchFolders(q, folders, search.controller.signal);
      if (activeSearch !== search) return;
      activeSearch = null;
      if (get().searchQuery.trim() === q) {
        lastSearch = { key, at: Date.now() };
        set({
          serverSearchResults: mergeSearchResults([found]),
          serverSearchQuery: q,
          selectedIds: [],
          isSearchingServer: false,
        });
      }
    } catch {
      if (activeSearch !== search) return;
      activeSearch = null;
      set({ isSearchingServer: false });
      useToastStore.getState().addToast({
        title: 'Search failed',
        description: 'The mail server could not be searched. Only messages already loaded are shown.',
        type: 'error',
      });
    }
  },

  toggleSelectId: (id) => set((s) => ({
    selectedIds: s.selectedIds.includes(id) ? s.selectedIds.filter((item) => item !== id) : [...s.selectedIds, id],
  })),
  selectAllIds: (ids) => set({ selectedIds: ids }),
  clearSelectedIds: () => set({ selectedIds: [] }),

  toggleFlag: (id, folderId) => {
    const row = findRow(get(), id, folderId);
    get().bulkToggleFlag(!row?.isFlagged, [targetRef(get(), id, folderId)]);
  },
  togglePin: (id, folderId) => {
    const target = targetRef(get(), id, folderId);
    const isPinned = !findRow(get(), id, target.folderId)?.isPinned;
    set((s) => ({ lastSnapshot: s.localEmails }));
    changePinState(target, isPinned);
    rememberUndo(() => changePinState(target, !isPinned));
  },
  markAsRead: (id, isRead, folderId) => {
    const row = findRow(get(), id, folderId);
    const target = targetRef(get(), id, folderId);
    const nextRead = isRead ?? (row ? !row.isRead : true);
    get().bulkMarkAsRead(nextRead, [target]);
    broadcastCrossTab(CROSSTAB_EVENTS.EMAIL_MUTATED, {
      action: nextRead ? 'read' : 'unread',
      emailId: id,
      folderId: target.folderId,
    });
  },
  markOpened: (refs) => {
    const read = refKeys(rowsForRefs(get(), refs).filter((m) => m.isRead));
    const unread = refs.filter((ref) => !read.has(refKey(ref)));
    if (unread.length > 0) changeReadState(unread, true);
  },
  markFolderAsRead: async (folderId) => {
    revertLastChange = null;
    const changed = get().localEmails.filter((m) => m.folderId === folderId && !m.isRead);
    set((s) => ({
      lastSnapshot: s.localEmails,
      localEmails: s.localEmails.map((m) => (m.folderId === folderId ? { ...m, isRead: true } : m)),
    }));
    const result = await emailsApi.markAllAsRead(folderId);
    if (!result) {
      set((s) => changeRows(s, refKeys(changed), (m) => ({ ...m, isRead: false })));
      return false;
    }
    useFolderStore.getState().clearUnread(folderId);
    await applyMutationResult(result);
    return true;
  },
  emptyFolder: async (folderId) => {
    revertLastChange = null;
    const removed = get().localEmails.filter((m) => m.folderId === folderId);
    set((s) => ({
      lastSnapshot: s.localEmails,
      localEmails: s.localEmails.filter((m) => m.folderId !== folderId),
      selectedMailId: null,
      selectedIds: [],
    }));
    const before = useFolderStore.getState().clearCounts(folderId);

    const result = await foldersApi.emptyFolder(folderId);
    if (result.success) {
      await clearFolderCache(folderId);
    } else {
      quietly(() =>
        set((s) => {
          const present = new Set(s.localEmails.map((m) => `${m.folderId}|${m.id}`));
          const missing = removed.filter((m) => !present.has(`${m.folderId}|${m.id}`));
          return { localEmails: [...s.localEmails, ...missing].sort(newestFirst) };
        })
      );
      useFolderStore.getState().adjustCounts(folderId, before);
    }
    return { success: result.success, message: result.message };
  },
  deleteEmail: (id, folderId, options) => {
    revertLastChange = null;
    const { folderId: folder } = targetRef(get(), id, folderId);
    const email = findRow(get(), id, folder);
    set((s) => {
      const targets = [{ id, folderId: folder }];
      return {
        lastSnapshot: s.localEmails,
        ...dropRows(s, refKeys(targets)),
        ...afterTargetsLeft(s, targets, false),
      };
    });
    broadcastCrossTab(CROSSTAB_EVENTS.EMAIL_MUTATED, {
      action: 'delete',
      emailId: id,
      folderId: folder,
    });
    void runRemoval({
      items: [{ folderId: folder, id }],
      rows: email ? [email] : [],
      send: (from, ids) => emailsApi.bulkDeleteEmails(ids, from, options),
      failureTitle: 'Could not delete',
    });
  },
  moveEmailToFolder: (emailId, folderId, sourceFolderId) =>
    get().bulkMoveToFolder(folderId, [targetRef(get(), emailId, sourceFolderId)]),
  copyEmailToFolder: async (emailId, folderId, sourceFolderId) => {
    const original = findRow(get(), emailId, sourceFolderId);
    if (!original) return false;
    revertLastChange = null;
    const copied: MailMessageMetadata = {
      ...original,
      id: `msg-copy-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      folderId,
    };
    set((s) => ({
      lastSnapshot: s.localEmails,
      localEmails: [copied, ...s.localEmails],
    }));
    const gained = isServerMessageId(emailId) ? { total: 1, unread: original.isRead ? 0 : 1 } : null;
    if (gained) useFolderStore.getState().adjustCounts(folderId, gained);
    const result = await emailsApi.copyEmail(emailId, folderId, original.folderId);
    if (result) {
      await invalidateFolderSync(folderId);
      await applyMutationResult(result);
      return true;
    }
    if (gained) useFolderStore.getState().adjustCounts(folderId, { total: -gained.total, unread: -gained.unread });
    set((s) => ({ localEmails: s.localEmails.filter((m) => m.id !== copied.id) }));
    return false;
  },
  categorizeEmail: (emailId, requested, folderId) => {
    // Tag with the IMAP-safe keyword ("$cat-blue"), whatever form the caller passed.
    const category = requested ? resolveCategoryKeyword(requested, useMailMetaStore.getState().categories) : null;
    const target = targetRef(get(), emailId, folderId);
    const email = findRow(get(), emailId, folderId);
    const existing = email ? categoryKeywordsOf(email, useMailMetaStore.getState().categories) : [];
    let addFlags: string[] | undefined;
    let removeFlags: string[] | undefined;

    if (!category) {
      removeFlags = existing.length > 0 ? existing : undefined;
    } else if (existing.includes(category)) {
      removeFlags = [category];
    } else {
      addFlags = [category];
    }

    set((s) => ({
      lastSnapshot: s.localEmails,
      ...changeRows(s, refKeys([target]), (m) => withKeywords(m, addFlags, removeFlags)),
    }));
    if (!addFlags && !removeFlags) return;

    const show = (add?: string[], remove?: string[]) =>
      set((s) => changeRows(s, refKeys([target]), (m) => withKeywords(m, add, remove)));
    rememberUndo(() => {
      show(removeFlags, addFlags);
      settleFlags(emailsApi.handleCustomFlags([emailId], removeFlags, addFlags, target.folderId), () => {
        show(addFlags, removeFlags);
        reportRefusedChange(1);
      });
    });
    settleFlags(emailsApi.handleCustomFlags([emailId], addFlags, removeFlags, target.folderId), () => {
      show(removeFlags, addFlags);
      reportRefusedChange(1);
    });
  },
  snoozeEmail: (id, folderId) => {
    revertLastChange = null;
    set((s) => ({
      ...dropRows(s, refKeys([targetRef(s, id, folderId)])),
      ...(s.selectedMailId === id ? { selectedMailId: null, selectedMailFolderId: null } : {}),
    }));
  },
  bulkDelete: (options, explicit) => {
    const targets = explicit ?? selectionRefs(get());
    if (targets.length === 0) return;
    revertLastChange = null;
    const removed = rowsForRefs(get(), targets);
    const keys = refKeys(targets);
    set((s) => ({
      lastSnapshot: s.localEmails,
      ...dropRows(s, keys),
      ...afterTargetsLeft(s, targets, !explicit),
    }));
    void runRemoval({
      items: targets,
      rows: removed,
      send: (from, group) => emailsApi.bulkDeleteEmails(group, from, options),
      failureTitle: 'Could not delete',
    });
  },
  bulkMarkAsRead: (isRead, explicit) => {
    const targets = explicit ?? selectionRefs(get());
    if (targets.length === 0) return;
    set((s) => ({ lastSnapshot: s.localEmails }));
    const changed = changeReadState(targets, isRead, reportRefusedChange);
    rememberUndo(() => changeReadState(changed, !isRead, reportRefusedChange));
  },
  bulkMoveToFolder: (folderId, explicit) => {
    const requested = explicit ?? selectionRefs(get());
    if (requested.length === 0) return;
    const targets = requested.filter((ref) => ref.folderId !== folderId);
    if (targets.length === 0) {
      if (!explicit) set({ selectedIds: [] });
      return;
    }
    revertLastChange = null;
    const keys = refKeys(targets);
    const moving = rowsForRefs(get(), targets);
    set((s) => ({
      lastSnapshot: s.localEmails,
      localEmails: s.localEmails.map((m) => (keys.has(refKey(m)) ? { ...m, folderId } : m)),
      serverSearchResults: s.serverSearchResults && s.serverSearchResults.filter((m) => !keys.has(refKey(m))),
      ...afterTargetsLeft(s, targets, !explicit),
    }));
    void runRemoval({
      items: targets,
      rows: moving,
      target: folderId,
      send: (from, group) => emailsApi.bulkMoveEmails(group, folderId, from),
      failureTitle: 'Could not move',
    });
  },
  bulkToggleFlag: (isFlagged, explicit) => {
    const targets = explicit ?? selectionRefs(get());
    if (targets.length === 0) return;
    set((s) => ({ lastSnapshot: s.localEmails }));
    const changed = changeFlagState(targets, isFlagged);
    rememberUndo(() => changeFlagState(changed, !isFlagged));
  },
  markImportant: (important, targets) => {
    if (targets.length === 0) return;
    set((s) => ({ lastSnapshot: s.localEmails }));
    const changed = changeImportance(targets, important);
    rememberUndo(() => changeImportance(changed, !important));
  },
  undoLastAction: () => {
    const revert = revertLastChange;
    if (!revert) return false;
    revert();
    revertLastChange = null;
    set({ lastSnapshot: null });
    return true;
  },
}));

const toRefs = (rows: MailMessageMetadata[]): MessageRef[] => rows.map(({ id, folderId }) => ({ id, folderId }));

/** Targets the server still has to change: real messages not already shown in the wanted state. */
function idsToChange(targets: MessageRef[], isDone: (row: MailMessageMetadata) => boolean): Map<string, string[]> {
  const done = refKeys(rowsForRefs(useMailStore.getState(), targets).filter(isDone));
  return groupIds(targets.filter((ref) => isServerMessageId(ref.id) && !done.has(refKey(ref))));
}

/** Shows a read state, stores it on the server, and puts it back when the server refuses. Returns the rows that changed. */
function changeReadState(targets: MessageRef[], isRead: boolean, onRefused?: (count: number) => void): MessageRef[] {
  const show = (refs: MessageRef[], read: boolean) =>
    useMailStore.setState((s) => changeRows(s, refKeys(refs), (m) => (m.isRead === read ? m : { ...m, isRead: read })));
  const changing = groupByFolder(rowsForRefs(useMailStore.getState(), targets).filter((m) => m.isRead !== isRead));
  const requests = idsToChange(targets, (m) => m.isRead === isRead);
  const { bumpUnread } = useFolderStore.getState();

  show(targets, isRead);
  for (const [folderId, rows] of changing) bumpUnread(folderId, isRead ? -rows.length : rows.length);

  for (const [folderId, ids] of requests) {
    holdRead(folderId, ids, isRead);
    settleFlags(
      emailsApi.bulkMarkAsRead(ids, isRead, folderId).then((result) => {
        settleRead(folderId, ids, isRead, result !== null);
        return result;
      }),
      () => {
        const rows = changing.get(folderId) ?? [];
        show(toRefs(rows), !isRead);
        bumpUnread(folderId, isRead ? rows.length : -rows.length);
        onRefused?.(ids.length);
      }
    );
  }
  return toRefs([...changing.values()].flat());
}

/** The same for a message's flag. */
function changeFlagState(targets: MessageRef[], isFlagged: boolean): MessageRef[] {
  const show = (refs: MessageRef[], flagged: boolean) =>
    useMailStore.setState((s) => changeRows(s, refKeys(refs), (m) => ({ ...m, isFlagged: flagged })));
  const changing = rowsForRefs(useMailStore.getState(), targets).filter((m) => m.isFlagged !== isFlagged);
  const requests = idsToChange(targets, (m) => m.isFlagged === isFlagged);

  show(targets, isFlagged);
  for (const [folderId, ids] of requests) {
    settleFlags(emailsApi.bulkToggleFlag(ids, isFlagged, folderId), () => {
      show(toRefs(changing.filter((m) => m.folderId === folderId)), !isFlagged);
      reportRefusedChange(ids.length);
    });
  }
  return toRefs(changing);
}

/** The same for the Important mark, kept on the server as a keyword. */
function changeImportance(targets: MessageRef[], important: boolean): MessageRef[] {
  const show = (refs: MessageRef[], on: boolean) =>
    useMailStore.setState((s) =>
      changeRows(s, refKeys(refs), (m) => {
        const others = (m.flags ?? []).filter((flag) => !isImportant({ flags: [flag] }));
        return { ...m, flags: on ? [...others, IMPORTANT_KEYWORD] : others };
      })
    );
  const changing = rowsForRefs(useMailStore.getState(), targets).filter((m) => isImportant(m) !== important);
  const requests = idsToChange(targets, (m) => isImportant(m) === important);
  const keyword = [IMPORTANT_KEYWORD];

  show(targets, important);
  for (const [folderId, ids] of requests) {
    settleFlags(emailsApi.handleCustomFlags(ids, important ? keyword : undefined, important ? undefined : keyword, folderId), () => {
      show(toRefs(changing.filter((m) => m.folderId === folderId)), !important);
      reportRefusedChange(ids.length);
    });
  }
  return toRefs(changing);
}

/** The same for a pin, kept on the server as a keyword. */
function changePinState(target: MessageRef, isPinned: boolean): void {
  const show = (pinned: boolean) =>
    useMailStore.setState((s) => changeRows(s, refKeys([target]), (m) => ({ ...m, isPinned: pinned })));
  show(isPinned);
  if (!isServerMessageId(target.id)) return;
  const keyword = [PINNED_KEYWORD];
  settleFlags(
    emailsApi.handleCustomFlags([target.id], isPinned ? keyword : undefined, isPinned ? undefined : keyword, target.folderId),
    () => {
      show(!isPinned);
      reportRefusedChange(1);
    }
  );
}

function withKeywords(message: MailMessageMetadata, add: string[] = [], remove: string[] = []): MailMessageMetadata {
  const kept = (list: string[] | undefined) => (list ?? []).filter((k) => !remove.includes(k));
  return {
    ...message,
    ...(message.flags ? { flags: kept(message.flags) } : {}),
    categoryKeywords: [...new Set([...kept(message.categoryKeywords), ...add])],
  };
}

function reportRefusedChange(count: number): void {
  useToastStore.getState().addToast({
    title: count === 1 ? 'Could not update the message' : `Could not update ${count} messages`,
    description: 'The server did not accept the change, so it was undone.',
    type: 'error',
  });
}

function targetRef(state: MailState, id: string, folderId?: string): MessageRef {
  return { id, folderId: folderId || findRow(state, id)?.folderId || state.selectedFolderId };
}

function selectionRefs(state: MailState): MessageRef[] {
  return refsForIds(state, state.selectedIds, state.selectedFolderId);
}

function afterTargetsLeft(state: MailState, targets: MessageRef[], clearSelection: boolean): Partial<MailState> {
  const ids = new Set(targets.map((ref) => ref.id));
  const openLeft = targets.some(
    (ref) =>
      ref.id === state.selectedMailId &&
      (!state.selectedMailFolderId || state.selectedMailFolderId === ref.folderId)
  );
  return {
    selectedIds: clearSelection ? [] : state.selectedIds.filter((id) => !ids.has(id)),
    ...(openLeft ? openAfter(state, targets) : {}),
  };
}

/** What to open once the open message left its folder: Settings > Reading pane > "when you move or delete". */
function openAfter(state: MailState, targets: MessageRef[]): Pick<MailState, 'selectedMailId' | 'selectedMailFolderId'> {
  const choice = useGeneralSettingsStore.getState().afterMoveOrDelete;
  const open = findRow(state, state.selectedMailId, state.selectedMailFolderId);
  const none = { selectedMailId: null, selectedMailFolderId: null };
  if (choice === 'returnToList' || !open) return none;

  const leaving = refKeys(targets);
  // Rows moved elsewhere stay loaded under their new folder; the next message comes from this one.
  const rows = state.serverSearchResults ?? state.localEmails.filter((m) => m.folderId === open.folderId);
  const at = rows.findIndex((m) => refKey(m) === refKey(open));
  const stays = (m: MailMessageMetadata) => !leaving.has(refKey(m));
  const after = rows.slice(at + 1).find(stays);
  const before = rows.slice(0, Math.max(at, 0)).reverse().find(stays);
  const next = choice === 'openPrevious' ? (before ?? after) : (after ?? before);
  return next ? { selectedMailId: next.id, selectedMailFolderId: next.folderId } : none;
}

interface RemovalOptions {
  items: MessageRef[];
  rows: MailMessageMetadata[];
  target?: string;
  send: (folderId: string, ids: string[]) => Promise<MutationResult | null>;
  failureTitle: string;
}

interface RemovalOutcome {
  folderId: string;
  ids: string[];
  result: MutationResult | null;
}

const EMPTY_RESULT: MutationResult = { folders: [], quota: null };

function groupByFolder(rows: MailMessageMetadata[]): Map<string, MailMessageMetadata[]> {
  const groups = new Map<string, MailMessageMetadata[]>();
  for (const row of rows) {
    const list = groups.get(row.folderId);
    if (list) list.push(row);
    else groups.set(row.folderId, [row]);
  }
  return groups;
}

function groupIds(items: MessageRef[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const { folderId, id } of items) {
    const ids = groups.get(folderId);
    if (ids) ids.push(id);
    else groups.set(folderId, [id]);
  }
  return groups;
}

async function applyMutationResult(result: MutationResult | null): Promise<void> {
  if (!result) return;
  await useFolderStore.getState().applyServerCounts(result.folders, useMailStore.getState().selectedFolderId);
  setInboxQuota(result.quota);
}

function settleFlags(request: Promise<MutationResult | null>, onRefused?: () => void): void {
  request
    .then((result) => (result ? applyMutationResult(result) : onRefused?.()))
    .catch(() => undefined);
}

function shiftCounts(
  rows: MailMessageMetadata[],
  folderId: string,
  ids: string[],
  target: string | undefined,
  direction: 1 | -1
): void {
  const onServer = new Set(ids.filter(isServerMessageId));
  if (onServer.size === 0) return;
  const unread = rows.filter((m) => m.folderId === folderId && onServer.has(m.id) && !m.isRead).length;
  const folders = useFolderStore.getState();
  folders.adjustCounts(folderId, { total: -onServer.size * direction, unread: -unread * direction });
  if (target) folders.adjustCounts(target, { total: onServer.size * direction, unread: unread * direction });
}

function restoreRefused(
  refused: RemovalOutcome[],
  rows: MailMessageMetadata[],
  target: string | undefined,
  failureTitle: string
): void {
  const refusedKeys = new Set(refused.flatMap(({ folderId, ids }) => ids.map((id) => messageKey(folderId, id))));
  const original = rows.filter((m) => refusedKeys.has(messageKey(m.folderId, m.id)));
  const originalById = new Map(original.map((m) => [m.id, m]));

  quietly(() =>
    useMailStore.setState((state) => {
      if (!state.serverSearchResults) return state;
      const present = refKeys(state.serverSearchResults);
      const missing = original.filter((m) => !present.has(refKey(m)));
      return { serverSearchResults: [...state.serverSearchResults, ...missing].sort(newestFirst) };
    })
  );
  quietly(() =>
    useMailStore.setState((state) => {
      if (target) {
        return {
          localEmails: state.localEmails.map((m) =>
            m.folderId === target ? (originalById.get(m.id) ?? m) : m
          ),
        };
      }
      const present = new Set(state.localEmails.map((m) => messageKey(m.folderId, m.id)));
      const missing = original.filter((m) => !present.has(messageKey(m.folderId, m.id)));
      return { localEmails: [...state.localEmails, ...missing].sort(newestFirst) };
    })
  );

  for (const { folderId, ids } of refused) shiftCounts(rows, folderId, ids, target, -1);

  const count = refusedKeys.size;
  useToastStore.getState().addToast({
    title: failureTitle,
    description:
      count === 1
        ? 'The server did not accept the change, so the message was put back.'
        : `The server did not accept the change, so ${count} messages were put back.`,
    type: 'error',
  });
}

async function runRemoval({ items, rows, target, send, failureTitle }: RemovalOptions): Promise<void> {
  const groups = groupIds(items);
  for (const [folderId, ids] of groups) {
    holdRemoval(folderId, ids);
    shiftCounts(rows, folderId, ids, target, 1);
  }

  const outcomes: RemovalOutcome[] = await Promise.all(
    [...groups].map(async ([folderId, ids]) => {
      const onServer = ids.filter(isServerMessageId);
      const result = onServer.length === 0 ? EMPTY_RESULT : await send(folderId, onServer);
      return { folderId, ids, result };
    })
  );
  const accepted = outcomes.filter((o) => o.result !== null);
  const refused = outcomes.filter((o) => o.result === null);

  for (const { folderId, ids, result } of outcomes) settleRemoval(folderId, ids, result !== null);

  await Promise.all(
    accepted.flatMap(({ folderId, ids }) => [
      deleteCachedEmails(folderId, ids),
      shiftFolderSyncTotal(folderId, -ids.filter(isServerMessageId).length),
    ])
  );
  if (target && accepted.length > 0) await invalidateFolderSync(target);
  for (const { result } of accepted) await applyMutationResult(result);

  if (refused.length > 0) restoreRefused(refused, rows, target, failureTitle);
}

useMailStore.subscribe((state, previous) => {
  if (suppressPersist || state.localEmails === previous.localEmails) return;
  const before = new Map(previous.localEmails.map((m) => [messageKey(m.folderId, m.id), m]));
  const edited = state.localEmails.filter((m) => {
    const old = before.get(messageKey(m.folderId, m.id));
    return old !== undefined && old !== m;
  });
  if (edited.length > 0) void saveCachedEmails(edited);
});
