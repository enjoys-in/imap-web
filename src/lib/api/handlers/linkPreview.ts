import { apiClient } from '../client';

export interface LinkPreview {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
}

/** The Open Graph card of a public web page (null when it has none or can't be read). */
export async function getLinkPreview(url: string): Promise<LinkPreview | null> {
  const res = await apiClient.get<{ success?: boolean; result?: LinkPreview | null }>(
    `/link-preview?url=${encodeURIComponent(url)}`
  );
  return res?.success === false ? null : res?.result ?? null;
}
