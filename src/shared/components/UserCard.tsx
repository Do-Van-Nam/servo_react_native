import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useSessionUser } from '@/core/auth';
import { navigation, PATHS } from '@/core/navigation';
import { initials } from '@/core/utils';
import { Avatar, Pressable, Text } from '@/design-system';

/** Signed-in user card at the bottom of the tablet sidebar; opens the account sheet. */
export function UserCard() {
  const user = useSessionUser();
  const { theme } = useUnistyles();
  const { t } = useTranslation();
  if (!user) return null;
  return (
    <Pressable
      onPress={() => navigation.navigate(PATHS.account)}
      accessibilityRole="button"
      accessibilityLabel={`${t('openAccount')}, ${user.name}`}
      style={styles.card}
      testID="sidebar-user"
    >
      <Avatar initials={initials(user.name)} color={theme.colors.role[user.role].avatar} />
      <View style={styles.text}>
        <Text variant="label" weight="semibold" numberOfLines={1}>
          {user.name}
        </Text>
        <Text variant="micro" tone="tertiary" numberOfLines={1}>
          {`${t(`shifts.${user.shift}`)} · ${user.shiftHours}`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[10],
    paddingVertical: theme.space[12],
    paddingHorizontal: theme.space[10],
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface[1],
  },
  text: { flex: 1, minWidth: 0 },
}));
