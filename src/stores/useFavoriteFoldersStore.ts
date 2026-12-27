'use client';

import { create } from 'zustand';
import { isArray, readPersisted, writePersisted } from '@/lib/storage/persisted';
import { getRegisteredFolder } from '@/lib/folders';
import type { MailFolder } from '@/types';

const STORAGE_KEY = 'airsend_favorite_folders';
const HIDDEN_PREFIX = '-';

interface FavoriteFoldersState {
  favoriteIds: string[];
  toggle: (folderId: string) => void;
  replaceAll: (favoriteIds: string[]) => void;
}

const isDefaultFavorite = (folder: Pick<MailFolder, 'displayName'>): boolean => folder.displayName === 'Notes';

export function isFavoriteFolder(folder: Pick<MailFolder, 'id' | 'displayName'>, favoriteIds: readonly string[]): boolean {
  if (favoriteIds.includes(folder.id)) return true;
  return isDefaultFavorite(folder) && !favoriteIds.includes(HIDDEN_PREFIX + folder.id);
}

export const useFavoriteFoldersStore = create<FavoriteFoldersState>((set) => ({
  favoriteIds: readPersisted<string[]>(STORAGE_KEY, [], isArray),
  replaceAll: (favoriteIds) => {
    writePersisted(STORAGE_KEY, favoriteIds);
    set({ favoriteIds });
  },
  toggle: (folderId) =>
    set((state) => {
      const folder = getRegisteredFolder(folderId);
      const favorite = folder ? isFavoriteFolder(folder, state.favoriteIds) : state.favoriteIds.includes(folderId);
      const rest = state.favoriteIds.filter((id) => id !== folderId && id !== HIDDEN_PREFIX + folderId);
      const favoriteIds = [...rest, favorite ? HIDDEN_PREFIX + folderId : folderId];
      writePersisted(STORAGE_KEY, favoriteIds);
      return { favoriteIds };
    }),
}));
