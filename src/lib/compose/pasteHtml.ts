import { sanitizeComposeHtml } from './composeBody';

/**
 * Rich clipboard HTML (web pages, Word, other mail) cleaned for pasting into
 * the compose editor: formatting is kept, but scripts, Office markup, foreign
 * classes, positioning and empty wrappers are dropped.
 */

const DROPPED_STYLE = /^(mso-|position|top|left|right|bottom|z-index|float|font-variant-|-webkit-|white-space|word-spacing|orphans|widows|text-indent|caret-color)/i;

function cleanStyle(style: string): string {
  return style
    .split(';')
    .map((rule) => rule.trim())
    .filter((rule) => rule && !DROPPED_STYLE.test(rule.split(':')[0].trim()))
    .join('; ');
}

export function cleanPastedHtml(raw: string): string {
  const fragment = /<!--StartFragment-->([\s\S]*?)<!--EndFragment-->/.exec(raw)?.[1] ?? raw;
  const safe = sanitizeComposeHtml(fragment);
  if (typeof DOMParser === 'undefined') return safe;

  const doc = new DOMParser().parseFromString(`<body>${safe}</body>`, 'text/html');
  for (const el of Array.from(doc.body.querySelectorAll<HTMLElement>('*'))) {
    const classes = Array.from(el.classList).filter((c) => c.startsWith('airsend-'));
    if (classes.length) el.className = classes.join(' ');
    else el.removeAttribute('class');
    const style = el.getAttribute('style');
    if (style !== null) {
      const kept = cleanStyle(style);
      if (kept) el.setAttribute('style', kept);
      else el.removeAttribute('style');
    }
  }
  // Attribute-less spans/fonts add nothing; keep their content only.
  for (const el of Array.from(doc.body.querySelectorAll('span, font'))) {
    if (!el.attributes.length) el.replaceWith(...Array.from(el.childNodes));
  }
  return doc.body.innerHTML.trim();
}
