import { useTranslation } from 'react-i18next';
import { useUnistyles } from 'react-native-unistyles';

import { useSessionUser } from '@/core/auth';
import { navigation, PATHS } from '@/core/navigation';
import { initials } from '@/core/utils';
import { Avatar, Pressable } from '@/design-system';

/** Initials avatar in the app bar; opens the account sheet. */
export function UserAvatarButton() {
  const user = useSessionUser();
  const { theme } = useUnistyles();
  const { t } = useTranslation();
  if (!user) return null;
  return (
    <Pressable
      onPress={() => navigation.navigate(PATHS.account)}
      accessibilityRole="button"
      accessibilityLabel={`${t('openAccount')}, ${user.name}`}
      hitSlop={6}
      testID="open-account"
    >
      <Avatar initials={initials(user.name)} color={theme.colors.role[user.role].avatar} />
    </Pressable>
  );
}
