import { escapeHtml, finalizeOutgoingHtml } from './composeBody';

interface PrintableDraft {
  to: string;
  cc: string;
  subject: string;
  body: string;
}

/** Prints just the message being written (headers and body), not the whole app. */
export function printDraft(draft: PrintableDraft): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return;
  }
  const row = (label: string, value: string) =>
    value.trim() ? `<tr><th>${label}</th><td>${escapeHtml(value)}</td></tr>` : '';
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(draft.subject || 'Draft')}</title>
<style>body{font-family:'Segoe UI',Arial,sans-serif;margin:24px;color:#111}table{border-collapse:collapse;margin-bottom:16px}
th{text-align:left;padding:2px 12px 2px 0;color:#555;font-weight:600;vertical-align:top}h1{font-size:16pt;margin:0 0 12px}</style>
</head><body><h1>${escapeHtml(draft.subject || '(No subject)')}</h1><table>${row('To', draft.to)}${row('Cc', draft.cc)}</table>
${finalizeOutgoingHtml(draft.body)}</body></html>`);
  doc.close();
  const cleanup = () => setTimeout(() => frame.remove(), 500);
  win.addEventListener('afterprint', cleanup, { once: true });
  // Let images and fonts load before the print dialog opens.
  setTimeout(() => {
    win.focus();
    win.print();
    cleanup();
  }, 100);
}
