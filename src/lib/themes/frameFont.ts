const FONT_VARIABLE = /var\((--font-(?:google-sans|geist-sans|geist-mono))\)/g;

const unquote = (family: string): string => family.trim().replace(/^["']|["']$/g, '');

/** The page's @font-face rules for these families, with URLs that also work outside its stylesheets. */
function pageFontFaces(families: ReadonlySet<string>): string {
  const faces: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const base = sheet.href ?? document.baseURI;
      for (const rule of Array.from(sheet.cssRules)) {
        if (!(rule instanceof CSSFontFaceRule) || !families.has(unquote(rule.style.getPropertyValue('font-family')))) continue;
        faces.push(rule.cssText.replace(/url\(["']?([^"')]+)["']?\)/g, (_, url: string) => `url("${new URL(url, base).href}")`));
      }
    } catch {
      // Another site's stylesheet (e.g. a browser extension's) cannot be read.
    }
  }
  return faces.join('\n');
}

/**
 * A font stack for a document of its own, such as the email frame: it has
 * neither the page's CSS variables nor its web fonts, so both come along.
 */
export function frameFont(stack: string): { family: string; faces: string } {
  const loaded = new Set<string>();
  const family = stack.replace(FONT_VARIABLE, (_, name: string) => {
    const value = typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    value.split(',').forEach((part) => loaded.add(unquote(part)));
    const system = name.endsWith('mono') ? 'ui-monospace' : '"Segoe UI", system-ui';
    return value ? `${value}, ${system}` : system;
  });
  return { family, faces: loaded.size > 0 && typeof document !== 'undefined' ? pageFontFaces(loaded) : '' };
}
