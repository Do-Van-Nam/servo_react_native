import { useEffect, useRef } from 'react';

import { useSessionStatus } from '../auth/session-store';
import { useLanguage } from '../i18n/language-store';
import { navigation } from '../navigation/navigation-service';
import { PATHS } from '../navigation/paths';

import type { NotificationService } from './notification-service';

/**
 * Mount once in the root layout: starts listeners (incl. cold-start tap), keeps channel names in
 * the current language, registers the device after sign-in and shows the permission primer once.
 */
export const useNotificationLifecycle = (service: NotificationService): void => {
  useEffect(() => service.start(), [service]);

  const language = useLanguage();
  const firstLanguage = useRef(language);
  useEffect(() => {
    if (language !== firstLanguage.current) void service.configure();
  }, [language, service]);

  const status = useSessionStatus();
  useEffect(() => {
    if (status !== 'signedIn') return;
    let active = true;
    void (async () => {
      await service.syncDevice();
      if (active && (await service.shouldShowPrimer())) {
        navigation.navigate(PATHS.notificationPermission);
      }
    })();
    return () => {
      active = false;
    };
  }, [status, service]);
};
