import type { StorageQuotaInfo } from '@/lib/api/handlers/folderQuota';

export interface QuotaUsage {
  usedBytes: number;
  limitBytes: number;
  /** 0–100, rounded. */
  percent: number;
  messages: { used: number; limit: number } | null;
}

/** Normalises the server's quota report; null when the server reports no storage limit. */
export function quotaUsage(quota: StorageQuotaInfo | undefined | null): QuotaUsage | null {
  const storage = quota?.storage;
  if (!storage || typeof storage.used !== 'number' || !storage.limit) return null;
  const raw = typeof storage.percentage === 'number' ? storage.percentage : (storage.used / storage.limit) * 100;
  const messages = quota?.messages && quota.messages.limit > 0 ? quota.messages : null;
  return {
    usedBytes: storage.used,
    limitBytes: storage.limit,
    percent: Math.min(100, Math.max(0, Math.round(raw))),
    messages,
  };
}
