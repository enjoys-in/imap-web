const TRACKER_URL_RE =
  /(\/open\b|\/track\b|\/pixel\b|\/beacon\b|wf\/open|trk\.|click\.|mailtrack|sendgrid\.net\/wf|list-manage\.com\/track|hubspot|mailchimp|mixpanel|intercom-mail|customer\.io|constantcontact)/i;

export interface TrackerScanResult {
  count: number;
  domains: string[];
}

export function scanTrackingPixels(html?: string): TrackerScanResult {
  if (!html) return { count: 0, domains: [] };
  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const domains = new Set<string>();
  let count = 0;

  for (const tag of imgTags) {
    const srcMatch = tag.match(/\bsrc=["']([^"']+)["']/i);
    if (!srcMatch) continue;
    const src = srcMatch[1];
    const isTiny =
      /\b(width|height)=["']?[01](px)?["']?/i.test(tag) ||
      /display\s*:\s*none/i.test(tag) ||
      /opacity\s*:\s*0\b/i.test(tag);
    const isTrackerUrl = TRACKER_URL_RE.test(src);

    if (isTiny || isTrackerUrl) {
      count += 1;
      try {
        if (/^https?:\/\//i.test(src)) {
          domains.add(new URL(src).hostname);
        }
      } catch {}
    }
  }

  return { count, domains: Array.from(domains) };
}

export type MessageCryptoStatus = 'none' | 'pgp-encrypted' | 'pgp-signed' | 'smime';

export function detectMessageCrypto(bodyText?: string, bodyHtml?: string): MessageCryptoStatus {
  const combined = `${bodyText || ''}\n${bodyHtml || ''}`;
  if (combined.includes('-----BEGIN PGP MESSAGE-----')) return 'pgp-encrypted';
  if (combined.includes('-----BEGIN PGP SIGNED MESSAGE-----')) return 'pgp-signed';
  if (combined.includes('-----BEGIN PKCS7-----') || combined.includes('application/pkcs7-mime')) return 'smime';
  return 'none';
}
