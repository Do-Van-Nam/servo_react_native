import { useTranslation } from 'react-i18next';

import { useIsOnline } from '@/core/network';
import { Banner } from '@/design-system';

/** Shows a top banner while the device is offline. */
export function OfflineBanner() {
  const online = useIsOnline();
  const { t } = useTranslation();
  return <Banner visible={!online} message={t('offline')} icon="wifiOff" />;
}
