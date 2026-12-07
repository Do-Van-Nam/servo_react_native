import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useInfra } from '@/composition';
import type { PermissionState } from '@/core/notifications';

/**
 * OS notification permission, re-read whenever the app returns to the foreground
 * (the user may have changed it in Settings).
 */
export const usePermissionState = () => {
  const { notifications } = useInfra();
  const [state, setState] = useState<PermissionState | null>(null);

  const refresh = useCallback(() => {
    void notifications.getPermission().then(setState);
  }, [notifications]);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const request = useCallback(async () => {
    const next = await notifications.requestPermission();
    setState(next);
    return next;
  }, [notifications]);

  return { state, refresh, request, openSettings: notifications.openSettings };
};
