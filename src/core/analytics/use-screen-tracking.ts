import { useGlobalSearchParams, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import type { Analytics } from './analytics';

/** Logs a screen view on every route change (mount once in the root layout). */
export const useScreenTracking = (analytics: Analytics): void => {
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    const props = Object.fromEntries(
      Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : v]),
    );
    analytics.screen(pathname, props);
  }, [analytics, pathname, params]);
};
