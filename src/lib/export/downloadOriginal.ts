import { getAuthToken } from '@/lib/api/client';
import { messageSourceUrl, openMessageSource } from '@/lib/api/handlers/messageSource';
import { pickFileSink, pipeResponseToSink } from './byteSink';

/**
 * Saves the original message (.eml) without holding it in memory:
 * - with a save picker (Chromium), the response body is streamed into the
 *   chosen file and auth travels in headers;
 * - otherwise the browser downloads `?download=1` itself (streamed to disk by
 *   the browser), with `token`/`api_key` in the URL because a navigation
 *   cannot send headers. It opens in a new tab so an error page never
 *   replaces the app; the tab closes itself once the download starts.
 *
 * Call straight from the click handler (the picker needs the user gesture).
 * Throws ExportCancelledError when the picker is closed.
 */
export async function downloadOriginalMessage(
  folder: string,
  uid: string | number,
  fileName: string
): Promise<'file' | 'browser'> {
  const sink = await pickFileSink(fileName, { description: 'Email message', mime: 'message/rfc822', extension: '.eml' });
  if (sink) {
    let res: Response;
    try {
      res = await openMessageSource(folder, uid);
    } catch (err) {
      await sink.abort().catch(() => undefined);
      throw err;
    }
    await pipeResponseToSink(res, sink);
    return 'file';
  }

  const anchor = document.createElement('a');
  anchor.href = messageSourceUrl(folder, uid, { download: true, token: getAuthToken() });
  anchor.download = fileName;
  anchor.target = '_blank';
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return 'browser';
}
