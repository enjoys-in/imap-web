import { saveBlob } from './download';
import { ExportCancelledError } from './collectMessages';

/**
 * Where an export writes its bytes: a file the user picked (written as it
 * goes, through the File System Access API) or memory, saved as one Blob.
 */
export interface ByteSink {
  write(chunk: Uint8Array): Promise<void>;
  /** Finishes the file (saves it, for the memory sink). */
  close(): Promise<void>;
  /** Drops what was written; a picked file is left untouched. */
  abort(): Promise<void>;
}

interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: { description?: string; accept: Record<string, string[]> }[];
}

type SaveFilePicker = (options?: SaveFilePickerOptions) => Promise<FileSystemFileHandle>;

function savePicker(): SaveFilePicker | null {
  if (typeof window === 'undefined') return null;
  const picker = (window as unknown as { showSaveFilePicker?: SaveFilePicker }).showSaveFilePicker;
  return typeof picker === 'function' ? picker.bind(window) : null;
}

/** True where the browser can write straight to a file the user picks (Chromium). */
export function canPickSaveFile(): boolean {
  return savePicker() !== null;
}

export interface SaveFileType {
  description: string;
  mime: string;
  extension: string;
}

/**
 * Asks where to save and returns a sink writing into that file, or null when
 * the browser has no save picker. Must be called while the click that
 * started the export is still active (before any other await). Throws
 * ExportCancelledError when the user closes the picker.
 */
export async function pickFileSink(fileName: string, type: SaveFileType): Promise<ByteSink | null> {
  const picker = savePicker();
  if (!picker) return null;
  let handle: FileSystemFileHandle;
  try {
    handle = await picker({
      suggestedName: fileName,
      types: [{ description: type.description, accept: { [type.mime]: [type.extension] } }],
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw new ExportCancelledError();
    // SecurityError (no user activation) and the like: fall back to memory.
    return null;
  }
  const writable = await handle.createWritable();
  return {
    write: (chunk) => writable.write(chunk as Uint8Array<ArrayBuffer>),
    close: () => writable.close(),
    // Chromium writes to a temporary file and only replaces the target on close.
    abort: () => writable.abort(),
  };
}

/** Collects the bytes and saves them as one download when closed. */
export function memorySink(fileName: string, mime: string): ByteSink {
  let parts: BlobPart[] = [];
  return {
    write: async (chunk) => {
      parts.push(chunk as Uint8Array<ArrayBuffer>);
    },
    close: async () => {
      saveBlob(new Blob(parts, { type: mime }), fileName);
      parts = [];
    },
    abort: async () => {
      parts = [];
    },
  };
}

/**
 * Copies a response body to a sink chunk by chunk; nothing larger than one
 * network chunk is held in memory. Aborts the sink when the copy fails.
 */
export async function pipeResponseToSink(res: Response, sink: ByteSink, signal?: AbortSignal): Promise<void> {
  if (!res.body) throw new Error('The response has no body.');
  const reader = res.body.getReader();
  try {
    for (;;) {
      if (signal?.aborted) throw new ExportCancelledError();
      const { done, value } = await reader.read();
      if (done) break;
      if (value) await sink.write(value);
    }
    await sink.close();
  } catch (err) {
    await reader.cancel().catch(() => undefined);
    await sink.abort().catch(() => undefined);
    throw err;
  }
}
