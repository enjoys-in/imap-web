/**
 * Turns web addresses written or pasted in the compose editor into links.
 * Walks text nodes only (outside links, code and the quoted original), so the
 * writer's formatting stays, and keeps the caret where it was.
 */

const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
const SKIP = 'a, code, pre, .airsend-quoted';
const CLOSERS: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

/** Drops trailing punctuation and an unmatched closing bracket ("(see https://x.com)."). */
function trimUrl(raw: string): string {
  let url = raw;
  for (;;) {
    const last = url.slice(-1);
    if (/[.,;:!?'"*]/.test(last)) {
      url = url.slice(0, -1);
      continue;
    }
    const opener = CLOSERS[last];
    if (opener && url.split(opener).length <= url.split(last).length - 1) {
      url = url.slice(0, -1);
      continue;
    }
    return url;
  }
}

const hrefOf = (url: string) => (/^www\./i.test(url) ? `https://${url}` : url);

function caretIn(root: HTMLElement): { node: Node; offset: number } | null {
  const sel = typeof window !== 'undefined' ? window.getSelection() : null;
  if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return null;
  const { startContainer, startOffset } = sel.getRangeAt(0);
  return root.contains(startContainer) ? { node: startContainer, offset: startOffset } : null;
}

/**
 * Links the web addresses in `root`'s text. `skipAtCaret`: an address the
 * caret is in or right after is left alone (it's still being typed). True when
 * anything changed.
 */
export function autoLink(root: HTMLElement, { skipAtCaret }: { skipAtCaret: boolean }): boolean {
  const caret = caretIn(root);
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const text = node.nodeValue ?? '';
      if (!/https?:\/\/|www\./i.test(text)) return NodeFilter.FILTER_REJECT;
      const skipped = node.parentElement?.closest(SKIP);
      return skipped && root.contains(skipped) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node as Text);

  let changed = false;
  for (const node of nodes) {
    const text = node.nodeValue ?? '';
    const isCaretNode = caret?.node === node;
    const pieces: { start: number; end: number; link?: string }[] = [];
    let last = 0;
    URL_PATTERN.lastIndex = 0;
    for (let match = URL_PATTERN.exec(text); match; match = URL_PATTERN.exec(text)) {
      const url = trimUrl(match[0]);
      const start = match.index;
      const end = start + url.length;
      if (url.length < 8 || (/^www\./i.test(url) && !/^www\.[^.]+\.[^.]{2,}/i.test(url))) continue;
      if (skipAtCaret && isCaretNode && caret && start < caret.offset && caret.offset <= end) continue;
      if (start > last) pieces.push({ start: last, end: start });
      pieces.push({ start, end, link: url });
      last = end;
    }
    if (!pieces.some((p) => p.link)) continue;
    if (last < text.length) pieces.push({ start: last, end: text.length });

    const doc = node.ownerDocument;
    const frag = doc.createDocumentFragment();
    let caretTarget: { node: Node; offset: number } | null = null;
    for (const piece of pieces) {
      const slice = text.slice(piece.start, piece.end);
      let created: Node;
      if (piece.link) {
        const a = doc.createElement('a');
        a.href = hrefOf(piece.link);
        a.textContent = slice;
        created = a;
      } else {
        created = doc.createTextNode(slice);
      }
      frag.appendChild(created);
      if (isCaretNode && caret && !piece.link && caret.offset >= piece.start && caret.offset <= piece.end) {
        caretTarget = { node: created, offset: caret.offset - piece.start };
      }
    }
    const lastNode = frag.lastChild;
    node.replaceWith(frag);
    changed = true;

    if (isCaretNode) {
      const sel = window.getSelection();
      const range = doc.createRange();
      if (caretTarget) range.setStart(caretTarget.node, caretTarget.offset);
      else if (lastNode) range.setStartAfter(lastNode);
      range.collapse(true);
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }
  return changed;
}

/** Replaces a link with its text. */
export function unlink(anchor: HTMLAnchorElement): void {
  const parent = anchor.parentNode;
  if (!parent) return;
  while (anchor.firstChild) parent.insertBefore(anchor.firstChild, anchor);
  parent.removeChild(anchor);
  parent.normalize();
}
