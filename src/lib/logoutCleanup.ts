import { foldersApi } from '@/lib/api';
import { findRegisteredSpecialFolder } from '@/lib/folders';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useMailStore } from '@/stores/useMailStore';

const CLEANUP_TIMEOUT_MS = 4000;

/**
 * Settings > Compose > "Empty Deleted Items when I sign out". Best effort:
 * sign-out never waits more than a few seconds and never fails because of it.
 */
export async function emptyTrashBeforeLogout(): Promise<void> {
  if (!useGeneralSettingsStore.getState().emptyDeletedOnLogout) return;
  const trash = findRegisteredSpecialFolder('Trash', useMailStore.getState().selectedAccountId || undefined);
  if (!trash) return;
  try {
    await Promise.race([
      foldersApi.emptyFolder(trash.id),
      new Promise((resolve) => setTimeout(resolve, CLEANUP_TIMEOUT_MS)),
    ]);
  } catch {
    // Signing out matters more than the cleanup.
  }
}
