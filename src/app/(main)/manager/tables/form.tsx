import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/shared';

export default function Route() {
  const { t } = useTranslation('tables');
  return <PlaceholderScreen title={t('admin.addTitle')} back />;
}
