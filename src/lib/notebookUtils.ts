export interface NotebookRevision {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  pinned?: boolean;
  reason?: string;
}

export interface NotebookNote {
  id: string;
  title: string;
  content: string;
  icon?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  isTemplate?: boolean;
  isDayTemplate?: boolean;
  isCodeNote?: boolean;
  codeLanguage?: string;
  dayKey?: string; // YYYY-MM-DD
  revisions: NotebookRevision[];
  trashedAt?: string;
}

export interface NotebookPlacement {
  id: string;
  noteId: string;
  parentId: string | null;
  order: number;
  prefix?: string;
}

export interface NotebookTab {
  id: string;
  noteId: string | null;
  pinned?: boolean;
}

export interface OutlineItem {
  level: number;
  text: string;
  line: number;
}

export interface BreadcrumbItem {
  placementId: string;
  noteId: string;
  title: string;
  icon?: string;
  prefix?: string;
}

export function getChildPlacements(
  placements: NotebookPlacement[],
  notesById: Record<string, NotebookNote>,
  parentId: string | null
): NotebookPlacement[] {
  return placements
    .filter((p) => p.parentId === parentId && notesById[p.noteId] && !notesById[p.noteId].trashedAt)
    .sort((a, b) => a.order - b.order);
}

export function getPlacementsForNote(
  placements: NotebookPlacement[],
  noteId: string
): NotebookPlacement[] {
  return placements.filter((p) => p.noteId === noteId);
}

/** Build all breadcrumb paths from root down to a note (handles clones & prevents cycles). */
export function getAllBreadcrumbs(
  placements: NotebookPlacement[],
  notesById: Record<string, NotebookNote>,
  noteId: string
): BreadcrumbItem[][] {
  const notePlacements = getPlacementsForNote(placements, noteId);
  if (notePlacements.length === 0) {
    const note = notesById[noteId];
    return note ? [[{ placementId: `orphan-${noteId}`, noteId, title: note.title, icon: note.icon }]] : [];
  }

  const results: BreadcrumbItem[][] = [];

  const buildFromPlacement = (placement: NotebookPlacement, visited: Set<string>): BreadcrumbItem[][] => {
    const note = notesById[placement.noteId];
    if (!note || visited.has(placement.id)) return [[]];
    const nextVisited = new Set(visited);
    nextVisited.add(placement.id);

    const crumb: BreadcrumbItem = {
      placementId: placement.id,
      noteId: note.id,
      title: note.title,
      icon: note.icon,
      prefix: placement.prefix,
    };

    if (!placement.parentId) return [[crumb]];
    const parentPlacements = getPlacementsForNote(placements, placement.parentId);
    if (parentPlacements.length === 0) return [[crumb]];

    const paths: BreadcrumbItem[][] = [];
    for (const pp of parentPlacements) {
      for (const prefixPath of buildFromPlacement(pp, nextVisited)) {
        paths.push([...prefixPath, crumb]);
      }
      if (paths.length >= 8) break;
    }
    return paths.length ? paths : [[crumb]];
  };

  for (const p of notePlacements) {
    results.push(...buildFromPlacement(p, new Set()));
    if (results.length >= 8) break;
  }
  return results;
}

export function isDescendantOf(
  placements: NotebookPlacement[],
  candidateNoteId: string,
  ancestorNoteId: string
): boolean {
  if (candidateNoteId === ancestorNoteId) return true;
  const stack = [ancestorNoteId];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (seen.has(current)) continue;
    seen.add(current);
    const children = placements.filter((p) => p.parentId === current);
    for (const c of children) {
      if (c.noteId === candidateNoteId) return true;
      stack.push(c.noteId);
    }
  }
  return false;
}

/** Extract H1-H4 headings from Markdown, skipping fenced code blocks. */
export function extractOutline(markdown: string): OutlineItem[] {
  const lines = markdown.split(/\r?\n/);
  const items: OutlineItem[] = [];
  let inCode = false;
  lines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (trimmed.startsWith('```')) {
      inCode = !inCode;
      return;
    }
    if (inCode) return;
    const match = trimmed.match(/^(#{1,4})\s+(.+?)\s*#*$/);
    if (match) {
      items.push({ level: match[1].length, text: match[2].trim(), line: idx });
    }
  });
  return items;
}

/** Extract [[Title]], [[id|Title]], and [label](note:id) targets outside fenced/inline code. */
function stripCode(markdown: string): string {
  return markdown.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
}

export function getBacklinks(notes: NotebookNote[], targetNote: NotebookNote): NotebookNote[] {
  const targetTitleLower = targetNote.title.trim().toLowerCase();
  const idToken = `note:${targetNote.id}`;

  return notes.filter((note) => {
    if (note.id === targetNote.id || note.trashedAt) return false;
    const cleaned = stripCode(note.content);
    if (cleaned.includes(idToken)) return true;

    const wikiRegex = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
    let m: RegExpExecArray | null;
    while ((m = wikiRegex.exec(cleaned)) !== null) {
      const left = m[1].trim();
      if (left === targetNote.id) return true;
      if (!m[2] && left.toLowerCase() === targetTitleLower) return true;
    }
    return false;
  });
}

export function resolveNoteLink(
  notes: NotebookNote[],
  ref: string
): NotebookNote | undefined {
  const trimmed = ref.trim();
  if (!trimmed) return undefined;
  const byId = notes.find((n) => !n.trashedAt && n.id === trimmed);
  if (byId) return byId;
  const lower = trimmed.toLowerCase();
  return notes.find((n) => !n.trashedAt && n.title.trim().toLowerCase() === lower);
}

/** Ranked Jump-box matcher (exact > prefix > word prefix > substring > subsequence). */
export function jumpScore(title: string, query: string): number {
  const t = title.trim().toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  if (t === q) return 1000;
  if (t.startsWith(q)) return 800 - Math.min(t.length, 100);
  const words = t.split(/[\s\-_/]+/);
  if (words.some((w) => w.startsWith(q))) return 600 - Math.min(t.length, 100);
  const subIdx = t.indexOf(q);
  if (subIdx !== -1) return 400 - subIdx;

  // Subsequence check
  let qi = 0;
  for (let i = 0; i < t.length && qi < q.length; i++) {
    if (t[i] === q[qi]) qi++;
  }
  if (qi === q.length) return 200 - Math.min(t.length, 100);
  return 0;
}

/** Full search supporting title:word, tag:name / #name, -tag:name. */
export function searchNotebookNotes(notes: NotebookNote[], rawQuery: string): NotebookNote[] {
  const active = notes.filter((n) => !n.trashedAt);
  const q = rawQuery.trim();
  if (!q) return active.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const tokens = q.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
  const titleTerms: string[] = [];
  const includeTags: string[] = [];
  const excludeTags: string[] = [];
  const generalTerms: string[] = [];

  for (const tok of tokens) {
    const lower = tok.replace(/"/g, '').toLowerCase();
    if (lower.startsWith('-tag:')) excludeTags.push(lower.slice(5));
    else if (lower.startsWith('tag:')) includeTags.push(lower.slice(4));
    else if (lower.startsWith('#') && lower.length > 1) includeTags.push(lower.slice(1));
    else if (lower.startsWith('title:')) titleTerms.push(lower.slice(6));
    else generalTerms.push(lower);
  }

  return active
    .filter((note) => {
      const titleLower = note.title.toLowerCase();
      const contentLower = note.content.toLowerCase();
      const tagsLower = note.tags.map((t) => t.toLowerCase());

      if (excludeTags.some((tg) => tagsLower.some((t) => t === tg || t.includes(tg)))) return false;
      if (!includeTags.every((tg) => tagsLower.some((t) => t === tg || t.includes(tg)))) return false;
      if (!titleTerms.every((term) => titleLower.includes(term))) return false;
      return generalTerms.every(
        (term) =>
          titleLower.includes(term) ||
          contentLower.includes(term) ||
          tagsLower.some((t) => t.includes(term))
      );
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function formatNoteFrontmatterMarkdown(note: NotebookNote): string {
  const lines: string[] = ['---'];
  lines.push(`id: ${note.id}`);
  lines.push(`title: "${note.title.replace(/"/g, '\\"')}"`);
  if (note.icon) lines.push(`icon: ${note.icon}`);
  if (note.tags.length > 0) lines.push(`tags: [${note.tags.map((t) => `"${t}"`).join(', ')}]`);
  if (note.isTemplate) lines.push(`template: true`);
  if (note.dayKey) lines.push(`day: ${note.dayKey}`);
  lines.push(`created: ${note.createdAt}`);
  lines.push(`updated: ${note.updatedAt}`);
  lines.push('---', '', note.content);
  return lines.join('\n');
}

export function downloadNoteAsMarkdown(note: NotebookNote): void {
  const md = formatNoteFrontmatterMarkdown(note);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = note.title.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'note';
  a.href = url;
  a.download = `${safeName}.md`;
  a.click();
  URL.revokeObjectURL(url);
}
