import { isTrackingPixel } from '@/lib/trackingDetector';
import { useContactsStore } from '@/stores/useContactsStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useSecurityStore } from '@/stores/useSecurityStore';

const IMAGE_TAG = /<img\b[^>]*>/gi;
const REMOTE_SOURCE = /\bsrc\s*=\s*["']?\s*(?:https?:)?\/\//i;
const REMOTE_CSS_URL = /url\(\s*(?:&quot;|["'])?\s*(?:https?:)?\/\/[^)]*\)/gi;

function remoteImagesAllowed(fromAddress: string): boolean {
  const sender = fromAddress.trim().toLowerCase();
  if (!sender) return false;
  if (useSecurityStore.getState().trustedImageSenders.includes(sender)) return true;
  return (
    useGeneralSettingsStore.getState().downloadInlineImages &&
    useContactsStore.getState().contacts.some((contact) => contact.email?.toLowerCase() === sender)
  );
}

export function quotableHtml(html: string, fromAddress: string, keepRemoteImages: boolean): string {
  const keepRemote = keepRemoteImages || remoteImagesAllowed(fromAddress);
  const withoutImages = html.replace(IMAGE_TAG, (tag) =>
    REMOTE_SOURCE.test(tag) && (!keepRemote || isTrackingPixel(tag)) ? '' : tag
  );
  return keepRemote ? withoutImages : withoutImages.replace(REMOTE_CSS_URL, 'none');
}
