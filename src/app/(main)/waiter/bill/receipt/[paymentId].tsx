import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/shared';

export default function Route() {
  const { t } = useTranslation('billing');
  return <PlaceholderScreen title={t('receiptSubtitle')} back />;
}
