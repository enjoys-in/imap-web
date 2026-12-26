'use client';

import { useEffect, useState } from 'react';
import { decodeText, type DecodedText } from '@/lib/attachments/textDecode';

/** Decodes a blob as text (BOM, then UTF-8, else windows-1252); null while reading. */
export function useDecodedText(blob: Blob | null): DecodedText | null {
  const [state, setState] = useState<{ blob: Blob; decoded: DecodedText } | null>(null);

  useEffect(() => {
    if (!blob) return;
    let cancelled = false;
    void blob.arrayBuffer().then(
      (buffer) => {
        if (!cancelled) setState({ blob, decoded: decodeText(buffer) });
      },
      () => {
        if (!cancelled) setState({ blob, decoded: { text: '', encoding: 'utf-8' } });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [blob]);

  return state && state.blob === blob ? state.decoded : null;
}
