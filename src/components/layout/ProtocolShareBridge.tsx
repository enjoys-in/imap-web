'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useComposeStore } from '@/stores/useComposeStore';

export function ProtocolShareBridge() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const mailto = params.get('mailto');
    const shareTitle = params.get('share_title');
    const shareText = params.get('share_text');
    const shareUrl = params.get('share_url');
    if (!mailto && !shareTitle && !shareText && !shareUrl) return;

    const compose = useComposeStore.getState();
    compose.openNew();

    if (mailto) {
      const cleaned = mailto.replace(/^(mailto:|web\+airsend:)/i, '');
      const [recipient, qs] = cleaned.split('?');
      const sp = new URLSearchParams(qs || '');
      compose.updateFields({
        to: decodeURIComponent(recipient || ''),
        subject: sp.get('subject') || '',
        body: sp.get('body') || '',
      });
    } else {
      compose.updateFields({
        subject: shareTitle || '',
        body: [shareText, shareUrl].filter(Boolean).join('\n'),
      });
    }

    router.replace(pathname);
  }, [params, router, pathname]);

  return null;
}
