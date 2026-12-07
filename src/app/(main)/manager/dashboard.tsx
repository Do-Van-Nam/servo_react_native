import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/shared';

export default function Route() {
  const { t } = useTranslation();
  return <PlaceholderScreen title={t('tabs.overview')} />;
}
