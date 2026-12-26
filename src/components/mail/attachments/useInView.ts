'use client';

import { useCallback, useState } from 'react';

/**
 * True once the element has come within `rootMargin` of the viewport; it stays
 * true afterwards. Returns a callback ref to attach to the element.
 */
export function useInView<T extends Element>(rootMargin = '200px'): [(node: T | null) => (() => void) | void, boolean] {
  const [seen, setSeen] = useState(false);
  const ref = useCallback(
    (node: T | null) => {
      if (!node || seen) return;
      if (typeof IntersectionObserver === 'undefined') {
        setSeen(true);
        return;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setSeen(true);
            observer.disconnect();
          }
        },
        { rootMargin }
      );
      observer.observe(node);
      return () => observer.disconnect();
    },
    [rootMargin, seen]
  );
  return [ref, seen];
}
