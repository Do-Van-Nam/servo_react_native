import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/shared';

export default function Route() {
  const { t } = useTranslation('staff');
  return <PlaceholderScreen title={t('addTitle')} back />;
}
