import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/shared';

export default function Route() {
  const { t } = useTranslation('notifications');
  return <PlaceholderScreen title={t('settingsTitle')} back />;
}
