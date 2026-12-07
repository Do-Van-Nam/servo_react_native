import { useTranslation } from 'react-i18next';

import { setLanguage, useLanguage } from '@/core/i18n';
import type { Language } from '@/core/types';
import { SegmentedControl } from '@/design-system';

const OPTIONS = [
  { value: 'vi', label: 'VI' },
  { value: 'en', label: 'EN' },
] as const satisfies readonly { value: Language; label: string }[];

/** Compact VI / EN switch from the app bar. */
export function LanguageSwitch() {
  const language = useLanguage();
  const { t } = useTranslation();
  return (
    <SegmentedControl
      variant="contrast"
      options={OPTIONS}
      value={language}
      onChange={(lng) => void setLanguage(lng)}
      accessibilityLabel={t('languageSwitch')}
      testID="language-switch"
    />
  );
}
