import * as Updates from 'expo-updates';
import { useEffect, useState } from 'react';

import { isForcedUpdate } from './force-flag';

import type { Logger } from '../logger/logger';

export type OtaState = 'idle' | 'checking' | 'downloaded' | 'forced' | 'applying';

/**
 * Checks EAS Update once at launch (production/staging builds only).
 * - Optional update: downloaded in the background, applied on next cold start.
 * - Forced update: the UI blocks with a "Update now" screen that reloads the app.
 */
export const useOtaUpdate = (logger: Logger) => {
  const [state, setState] = useState<OtaState>('idle');

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let cancelled = false;
    (async () => {
      try {
        setState('checking');
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable) return void (!cancelled && setState('idle'));
        const forced = isForcedUpdate(check.manifest);
        await Updates.fetchUpdateAsync();
        if (!cancelled) setState(forced ? 'forced' : 'downloaded');
      } catch (e) {
        logger.warn('[ota] update check failed', e);
        if (!cancelled) setState('idle');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [logger]);

  const apply = async () => {
    setState('applying');
    await Updates.reloadAsync();
  };

  return { state, apply };
};
