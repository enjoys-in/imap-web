const SIZE = 64;
const FALLBACK_ICON = '/favicon.ico';
const BADGE_COLOR = '#d13438';

const images = new Map<string, Promise<HTMLImageElement | null>>();
let drawToken = 0;

function iconLinks(): HTMLLinkElement[] {
  const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
  if (links.length > 0) return links;
  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = FALLBACK_ICON;
  document.head.appendChild(link);
  return [link];
}

function originalHref(link: HTMLLinkElement): string {
  link.dataset.airsendOriginal ??= link.getAttribute('href') || FALLBACK_ICON;
  link.dataset.airsendType ??= link.getAttribute('type') || '';
  return link.dataset.airsendOriginal;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  let pending = images.get(src);
  if (!pending) {
    pending = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    images.set(src, pending);
  }
  return pending;
}

function drawBadge(base: HTMLImageElement | null, count: number): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (base) ctx.drawImage(base, 0, 0, SIZE, SIZE);

  const label = count > 99 ? '99+' : String(count);
  const radius = label.length > 2 ? 24 : 20;
  const cx = SIZE - radius;
  const cy = radius;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = BADGE_COLOR;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${label.length > 2 ? 20 : label.length > 1 ? 24 : 28}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 1);
  return canvas.toDataURL('image/png');
}

/** True when the favicons already show `count` (e.g. after the router re-rendered <head>). */
export const faviconShows = (count: number): boolean =>
  iconLinks().every((link) => (link.dataset.airsendBadge ?? '0') === String(Math.max(0, count)));

/**
 * Draws the unread count on the tab icon, or restores the original icon at zero.
 * Later calls win over slower earlier ones.
 */
export async function setFaviconBadge(count: number): Promise<void> {
  if (typeof document === 'undefined') return;
  const token = ++drawToken;
  const links = iconLinks();
  if (count <= 0) {
    for (const link of links) {
      link.href = originalHref(link);
      if (link.dataset.airsendType) link.type = link.dataset.airsendType;
      link.dataset.airsendBadge = '0';
    }
    return;
  }
  const base = await loadImage(originalHref(links[0]));
  if (token !== drawToken) return;
  const badged = drawBadge(base, count);
  if (!badged) return;
  for (const link of links) {
    originalHref(link);
    link.removeAttribute('type');
    link.href = badged;
    link.dataset.airsendBadge = String(count);
  }
}
