import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppBar } from '@/design-system';

import { LanguageSwitch } from './LanguageSwitch';
import { UserAvatarButton } from './UserAvatarButton';

import type { ReactNode } from 'react';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Show the round back button (pops the stack, or `onBack` if given). */
  back?: boolean;
  onBack?: () => void;
  /** Replaces the default VI/EN switch + avatar. */
  right?: ReactNode;
}

/** App bar used by every signed-in screen: title + subtitle, VI/EN switch and the user avatar. */
export function ScreenHeader({ title, subtitle, back, onBack, right }: ScreenHeaderProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const handleBack = onBack ?? (() => (router.canGoBack() ? router.back() : undefined));
  return (
    <AppBar
      title={title}
      subtitle={subtitle}
      onBack={back || onBack ? handleBack : undefined}
      backLabel={t('back')}
      right={
        right ?? (
          <>
            <LanguageSwitch />
            <UserAvatarButton />
          </>
        )
      }
    />
  );
}
