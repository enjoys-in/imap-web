/** Saves a Blob to disk through a temporary object URL. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** A file-system safe base name (no extension). */
export function safeFileName(text: string | undefined | null, fallback = 'message', max = 60): string {
  const cleaned = (text || '').replace(/[^a-zA-Z0-9_ -]/g, '_').replace(/\s+/g, '_').replace(/_+/g, '_');
  return cleaned.replace(/^_+|_+$/g, '').slice(0, max) || fallback;
}

/** "2026-12-27" in the user's local time zone. */
export function localDateStamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
