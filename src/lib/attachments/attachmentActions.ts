import { loadAttachmentBlob } from './attachmentBlobs';
import type { AttachmentRef } from './attachmentRequest';

/** How long a blob URL handed to a new tab stays valid (the tab reads it on load). */
const TAB_URL_LIFETIME_MS = 5 * 60 * 1000;

/** Saves a blob under the attachment's own name. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Firefox reads the URL after click() returns; give it a moment before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Downloads a part (reusing a copy already in memory) and saves it. */
export async function downloadAttachmentFile(ref: AttachmentRef, fileName: string): Promise<void> {
  saveBlob(await loadAttachmentBlob(ref), fileName);
}

/**
 * Opens bytes in a new tab as `type` (a whitelisted preview type, never HTML or
 * SVG). Call from the click handler itself so the popup is not blocked.
 */
export function openBlobInTab(blob: Blob, type: string): void {
  const url = URL.createObjectURL(new Blob([blob], { type }));
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), TAB_URL_LIFETIME_MS);
}

/**
 * Opens a part that is not downloaded yet: the tab is opened synchronously
 * (so it is not treated as a popup), then pointed at the blob once it arrives.
 */
export async function openAttachmentInTab(ref: AttachmentRef, type: string): Promise<void> {
  const tab = window.open('', '_blank');
  if (!tab) throw new Error('The browser blocked the new tab');
  tab.opener = null;
  try {
    tab.document.title = 'Loading attachment…';
    const blob = await loadAttachmentBlob(ref);
    const url = URL.createObjectURL(new Blob([blob], { type }));
    tab.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), TAB_URL_LIFETIME_MS);
  } catch (err) {
    tab.close();
    throw err;
  }
}
