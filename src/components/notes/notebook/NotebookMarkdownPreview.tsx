'use client';

import React from 'react';
import { Check, FileCode } from '@/components/ui/icons';
import { resolveNoteLink, type NotebookNote } from '@/lib/notebookUtils';
import { cn } from '@/lib/utils';

interface NotebookMarkdownPreviewProps {
  markdown: string;
  notes: NotebookNote[];
  onOpenNote: (noteId: string, opts?: { newTab?: boolean; background?: boolean }) => void;
  onToggleCheckbox: (lineIndex: number) => void;
}

/** Parse inline Markdown safely into React nodes (never uses dangerouslySetInnerHTML). */
function renderInline(
  text: string,
  notes: NotebookNote[],
  onOpenNote: NotebookMarkdownPreviewProps['onOpenNote'],
  keyPrefix: string
): React.ReactNode[] {
  const tokenRegex =
    /(\[\[[^\]]+\]\]|\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|==[^=]+==|<u>[\s\S]*?<\/u>|\*[^*]+\*)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('[[') && token.endsWith(']]')) {
      const inner = token.slice(2, -2);
      const pipeIdx = inner.indexOf('|');
      const ref = pipeIdx >= 0 ? inner.slice(0, pipeIdx) : inner;
      const label = pipeIdx >= 0 ? inner.slice(pipeIdx + 1) : inner;
      const target = resolveNoteLink(notes, ref);
      if (target) {
        parts.push(
          <button
            key={key}
            type="button"
            onClick={(e) => onOpenNote(target.id, { newTab: e.ctrlKey || e.metaKey, background: e.ctrlKey || e.metaKey })}
            onAuxClick={(e) => {
              if (e.button === 1) {
                e.preventDefault();
                onOpenNote(target.id, { newTab: true, background: true });
              }
            }}
            className="text-accent-fg underline decoration-accent/50 hover:decoration-accent font-medium cursor-pointer"
          >
            {label}
          </button>
        );
      } else {
        parts.push(
          <span key={key} className="text-fg-muted underline decoration-dashed" title="Linked note not found">
            {label}
          </span>
        );
      }
    } else if (token.startsWith('[') && token.includes('](')) {
      const sep = token.indexOf('](');
      const label = token.slice(1, sep);
      const href = token.slice(sep + 2, -1).trim();
      if (href.startsWith('note:')) {
        const noteId = href.slice(5);
        parts.push(
          <button
            key={key}
            type="button"
            onClick={(e) => onOpenNote(noteId, { newTab: e.ctrlKey || e.metaKey, background: e.ctrlKey || e.metaKey })}
            className="text-accent-fg underline decoration-accent/50 hover:decoration-accent font-medium cursor-pointer"
          >
            {label}
          </button>
        );
      } else if (/^(https?:|mailto:)/i.test(href)) {
        parts.push(
          <a
            key={key}
            href={href}
            target={href.startsWith('mailto:') ? undefined : '_blank'}
            rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
            className="text-accent-fg underline hover:opacity-80"
          >
            {label}
          </a>
        );
      } else {
        parts.push(label);
      }
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={key} className="px-1.5 py-0.5 rounded bg-elevated border border-line font-mono text-[0.85em] text-fg">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key} className="font-semibold text-fg">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      parts.push(<del key={key} className="line-through text-fg-muted">{token.slice(2, -2)}</del>);
    } else if (token.startsWith('==') && token.endsWith('==')) {
      parts.push(
        <mark key={key} className="px-1 rounded bg-amber-300/40 dark:bg-amber-500/30 text-fg">
          {token.slice(2, -2)}
        </mark>
      );
    } else if (token.startsWith('<u>') && token.endsWith('</u>')) {
      parts.push(<u key={key} className="underline">{token.slice(3, -4)}</u>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={key} className="italic">{token.slice(1, -1)}</em>);
    } else {
      parts.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function NotebookMarkdownPreview({
  markdown,
  notes,
  onOpenNote,
  onToggleCheckbox,
}: NotebookMarkdownPreviewProps) {
  const lines = markdown.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block (including safe mermaid source viewer with zero external loads)
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim().toLowerCase();
      const codeLines: string[] = [];
      const start = i;
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <div
          key={`code-${start}`}
          className="my-3 rounded-lg border border-line bg-surface overflow-hidden"
        >
          <div className="px-3 py-1.5 border-b border-line flex items-center justify-between text-[10px] font-mono text-fg-muted">
            <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
              <FileCode className="w-3 h-3 text-accent-fg" />
              {lang === 'mermaid' ? 'Mermaid diagram source' : lang || 'code'}
            </span>
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(codeLines.join('\n'))}
              className="hover:text-fg cursor-pointer"
            >
              Copy
            </button>
          </div>
          <pre className="p-3 overflow-x-auto font-mono text-xs leading-relaxed text-fg-secondary">
            {codeLines.join('\n')}
          </pre>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-4 border-line" />);
      i++;
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = renderInline(headingMatch[2], notes, onOpenNote, `h-${i}`);
      const cls =
        level === 1
          ? 'text-xl font-bold mt-5 mb-2 text-fg tracking-tight'
          : level === 2
          ? 'text-lg font-semibold mt-4 mb-2 text-fg tracking-tight'
          : level === 3
          ? 'text-base font-semibold mt-3 mb-1.5 text-fg'
          : 'text-sm font-semibold mt-3 mb-1 text-fg-secondary';
      blocks.push(<div key={`h-${i}`} className={cls}>{content}</div>);
      i++;
      continue;
    }

    // Table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\|?[\s:-]+\|[\s|:-]+\|?$/.test(lines[i + 1].trim())) {
      const parseRow = (row: string) =>
        row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const header = parseRow(line);
      const start = i;
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`tbl-${start}`} className="my-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-surface border-b border-line">
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci} className="px-3 py-2 font-semibold text-fg border-r border-line last:border-r-0">
                    {renderInline(cell, notes, onOpenNote, `th-${start}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r, ri) => (
                <tr key={ri} className="hover:bg-hover/50">
                  {r.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 text-fg-secondary border-r border-line last:border-r-0">
                      {renderInline(cell, notes, onOpenNote, `td-${start}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const qLines: string[] = [];
      const start = i;
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote key={`q-${start}`} className="my-2.5 pl-3 border-l-2 border-accent/60 text-fg-secondary italic text-sm space-y-1">
          {qLines.map((ql, qi) => (
            <p key={qi}>{renderInline(ql, notes, onOpenNote, `q-${start}-${qi}`)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Task checklist / bullet list
    if (/^[-*+]\s+/.test(trimmed)) {
      const start = i;
      const items: { idx: number; checked: boolean | null; text: string }[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const raw = lines[i].trim().replace(/^[-*+]\s+/, '');
        const checkMatch = raw.match(/^\[([ xX])\]\s*(.*)$/);
        if (checkMatch) {
          items.push({ idx: i, checked: checkMatch[1].toLowerCase() === 'x', text: checkMatch[2] });
        } else {
          items.push({ idx: i, checked: null, text: raw });
        }
        i++;
      }
      blocks.push(
        <ul key={`ul-${start}`} className="my-2 space-y-1.5 text-sm text-fg-secondary">
          {items.map((item) => (
            <li key={item.idx} className="flex items-start gap-2">
              {item.checked !== null ? (
                <button
                  type="button"
                  onClick={() => onToggleCheckbox(item.idx)}
                  aria-label={item.checked ? 'Mark incomplete' : 'Mark complete'}
                  className={cn(
                    'mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors',
                    item.checked ? 'bg-accent border-accent text-white' : 'border-line-strong bg-canvas hover:border-accent'
                  )}
                >
                  {item.checked && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
              ) : (
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-fg-muted shrink-0 ml-1" />
              )}
              <span className={cn('flex-1 leading-relaxed', item.checked && 'line-through text-fg-muted')}>
                {renderInline(item.text, notes, onOpenNote, `li-${item.idx}`)}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const start = i;
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${start}`} className="my-2 pl-5 list-decimal space-y-1 text-sm text-fg-secondary">
          {items.map((text, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(text, notes, onOpenNote, `ol-${start}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    blocks.push(
      <p key={`p-${i}`} className="my-2 text-sm text-fg-secondary leading-relaxed">
        {renderInline(line, notes, onOpenNote, `p-${i}`)}
      </p>
    );
    i++;
  }

  return <div className="space-y-0.5">{blocks}</div>;
}
