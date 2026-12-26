/**
 * Decides how an attachment can be previewed. Servers often label parts
 * `application/octet-stream`; then the type comes from the file extension, but
 * only from a whitelist, so a name can never turn bytes into HTML or script.
 */

export type AttachmentKind =
  | 'image'
  | 'pdf'
  | 'text'
  | 'csv'
  | 'json'
  | 'audio'
  | 'video'
  | 'calendar'
  | 'vcard'
  | 'other';

export type AttachmentIconGroup = AttachmentKind | 'archive' | 'spreadsheet' | 'document' | 'presentation';

export interface AttachmentTypeInfo {
  kind: AttachmentKind;
  /** Whitelisted MIME type used for the preview blob; '' when nothing safe is known. */
  mime: string;
  extension: string;
  icon: AttachmentIconGroup;
  /** The file type can run code once saved (exe, scripts, macro documents…). */
  dangerous: boolean;
  /** A blob of this type is safe to open as a top-level page on our origin. */
  openInTab: boolean;
}

/** Text-like previews read the whole part into memory; larger ones only offer Download. */
export const TEXT_PREVIEW_MAX_BYTES = 2 * 1024 * 1024;
/** Blob-based previews above this size wait for "Load preview". */
export const LARGE_PREVIEW_BYTES = 25 * 1024 * 1024;
/** Image cards skip the thumbnail above this size. */
export const THUMBNAIL_MAX_BYTES = 15 * 1024 * 1024;

const EXT_MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jpe: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', svg: 'image/svg+xml', ico: 'image/x-icon',
  pdf: 'application/pdf',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', oga: 'audio/ogg',
  ogg: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', weba: 'audio/webm',
  mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime',
  csv: 'text/csv', tsv: 'text/tab-separated-values', json: 'application/json',
  ics: 'text/calendar', vcf: 'text/vcard', vcard: 'text/vcard', eml: 'message/rfc822',
};

const TEXT_EXTENSIONS = new Set([
  'txt', 'text', 'log', 'md', 'markdown', 'xml', 'html', 'htm', 'css', 'js', 'mjs', 'ts', 'tsx', 'jsx',
  'py', 'rb', 'php', 'java', 'kt', 'c', 'h', 'cpp', 'hpp', 'cs', 'go', 'rs', 'swift', 'sh', 'bash',
  'ps1', 'bat', 'cmd', 'sql', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env', 'properties',
  'diff', 'patch', 'srt', 'vtt', 'eml', 'rtf', 'tex', 'gitignore',
]);

/** Declared types trusted as-is (lower case, no parameters). */
const SAFE_MIME_KIND: Record<string, AttachmentKind> = {
  'image/png': 'image', 'image/jpeg': 'image', 'image/jpg': 'image', 'image/pjpeg': 'image',
  'image/gif': 'image', 'image/webp': 'image', 'image/avif': 'image', 'image/bmp': 'image',
  'image/svg+xml': 'image', 'image/x-icon': 'image', 'image/vnd.microsoft.icon': 'image',
  'application/pdf': 'pdf',
  'text/plain': 'text', 'text/markdown': 'text', 'text/xml': 'text', 'application/xml': 'text',
  'text/html': 'text', 'text/css': 'text', 'message/rfc822': 'text', 'text/x-log': 'text',
  'text/csv': 'csv', 'text/tab-separated-values': 'csv', 'application/json': 'json',
  'text/calendar': 'calendar', 'application/ics': 'calendar',
  'text/vcard': 'vcard', 'text/x-vcard': 'vcard', 'text/directory': 'vcard',
  'audio/mpeg': 'audio', 'audio/mp3': 'audio', 'audio/mp4': 'audio', 'audio/aac': 'audio',
  'audio/wav': 'audio', 'audio/x-wav': 'audio', 'audio/wave': 'audio', 'audio/ogg': 'audio',
  'audio/webm': 'audio', 'audio/flac': 'audio', 'audio/x-flac': 'audio', 'audio/x-m4a': 'audio',
  'video/mp4': 'video', 'video/webm': 'video', 'video/ogg': 'video', 'video/quicktime': 'video',
};

const GENERIC_MIME = new Set([
  '', 'application/octet-stream', 'binary/octet-stream', 'application/binary', 'application/unknown',
  'application/x-download', 'application/force-download', 'application/download',
]);

/** Extensions that win over a generic or plain-text label. */
const EXTENSION_KIND: Record<string, AttachmentKind> = {
  csv: 'csv', tsv: 'csv', json: 'json', ics: 'calendar', vcf: 'vcard', vcard: 'vcard',
};

const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'msi', 'msp', 'msix', 'appx', 'bat', 'cmd', 'com', 'scr', 'pif', 'cpl', 'dll', 'sys', 'drv',
  'js', 'jse', 'mjs', 'vbs', 'vbe', 'wsf', 'wsh', 'wsc', 'ps1', 'psm1', 'psd1', 'hta', 'jar', 'lnk',
  'reg', 'inf', 'scf', 'url', 'application', 'gadget', 'msc', 'chm', 'iso', 'img', 'vhd', 'vhdx',
  'docm', 'dotm', 'xlsm', 'xltm', 'xlam', 'pptm', 'potm', 'ppam', 'sldm', 'apk', 'app', 'dmg', 'pkg',
  'command', 'sh', 'html', 'htm', 'xhtml', 'shtml', 'svgz',
]);

const ICON_BY_EXTENSION: Record<string, AttachmentIconGroup> = {
  zip: 'archive', rar: 'archive', '7z': 'archive', tar: 'archive', gz: 'archive', tgz: 'archive',
  bz2: 'archive', xz: 'archive', zst: 'archive',
  xls: 'spreadsheet', xlsx: 'spreadsheet', xlsm: 'spreadsheet', ods: 'spreadsheet', numbers: 'spreadsheet',
  doc: 'document', docx: 'document', docm: 'document', odt: 'document', rtf: 'document', pages: 'document',
  ppt: 'presentation', pptx: 'presentation', pptm: 'presentation', odp: 'presentation', key: 'presentation',
};

export function fileExtension(fileName: string): string {
  const base = (fileName || '').trim().toLowerCase().split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot > 0 && dot < base.length - 1 ? base.slice(dot + 1) : '';
}

function normalizeMime(contentType: string | undefined | null): string {
  return (contentType || '').split(';')[0].trim().toLowerCase();
}

function kindFor(mime: string, extension: string): { kind: AttachmentKind; mime: string } {
  const declared = SAFE_MIME_KIND[mime];
  const byExtension = EXTENSION_KIND[extension];
  // A plain or generic label with a structured extension (data.csv as text/plain) uses the extension.
  if (byExtension && (GENERIC_MIME.has(mime) || mime === 'text/plain' || !declared)) {
    return { kind: byExtension, mime: EXT_MIME[extension] };
  }
  if (declared) return { kind: declared, mime: mime === 'image/jpg' || mime === 'image/pjpeg' ? 'image/jpeg' : mime };
  if (!GENERIC_MIME.has(mime) && !mime.startsWith('text/')) return { kind: 'other', mime: '' };
  const fromExt = EXT_MIME[extension];
  if (fromExt && SAFE_MIME_KIND[fromExt]) return { kind: SAFE_MIME_KIND[fromExt], mime: fromExt };
  if (TEXT_EXTENSIONS.has(extension) || mime.startsWith('text/')) return { kind: 'text', mime: 'text/plain' };
  return { kind: 'other', mime: '' };
}

export function detectAttachmentType(contentType: string | undefined | null, fileName: string): AttachmentTypeInfo {
  const extension = fileExtension(fileName);
  const { kind, mime } = kindFor(normalizeMime(contentType), extension);
  const icon: AttachmentIconGroup = kind === 'other' || kind === 'text' ? ICON_BY_EXTENSION[extension] ?? kind : kind;
  return {
    kind,
    mime,
    extension,
    icon,
    dangerous: DANGEROUS_EXTENSIONS.has(extension),
    // SVG and HTML can run script when opened as a page on our origin; vCard/ICS add nothing there.
    openInTab:
      (kind === 'image' && mime !== 'image/svg+xml') ||
      kind === 'pdf' || kind === 'audio' || kind === 'video' ||
      kind === 'text' || kind === 'csv' || kind === 'json',
  };
}

/** The type stamped on a blob before it is shown; text is always text/plain so it never renders as HTML. */
export function previewBlobType(info: AttachmentTypeInfo): string {
  if (info.kind === 'text' || info.kind === 'csv' || info.kind === 'json' || info.kind === 'calendar' || info.kind === 'vcard') {
    return 'text/plain;charset=utf-8';
  }
  return info.mime || 'application/octet-stream';
}

/** Whether a preview needs the bytes in memory first (everything but streamed media and plain cards). */
export function needsBlob(kind: AttachmentKind): boolean {
  return kind !== 'audio' && kind !== 'video' && kind !== 'other';
}

/** Text-like kinds are only previewed up to TEXT_PREVIEW_MAX_BYTES. */
export function isTextKind(kind: AttachmentKind): boolean {
  return kind === 'text' || kind === 'csv' || kind === 'json' || kind === 'calendar' || kind === 'vcard';
}

const KIND_LABEL: Record<AttachmentKind, string> = {
  image: 'image', pdf: 'PDF document', text: 'text file', csv: 'spreadsheet (CSV)', json: 'JSON file',
  audio: 'audio', video: 'video', calendar: 'calendar event', vcard: 'contact card', other: 'file',
};

export function describeAttachmentType(info: AttachmentTypeInfo): string {
  const ext = info.extension.toUpperCase();
  if (info.kind === 'pdf') return KIND_LABEL.pdf;
  if (info.kind === 'other') return ext ? `${ext} file` : 'File';
  return ext ? `${ext} ${KIND_LABEL[info.kind]}` : KIND_LABEL[info.kind];
}
