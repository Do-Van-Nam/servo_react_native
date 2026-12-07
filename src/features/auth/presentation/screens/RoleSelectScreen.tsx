import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { navigation, PATHS } from '@/core/navigation';
import { ROLE_TAGS, ROLES, type Role } from '@/core/types';
import { Icon, layout, Pressable, Text, Tile } from '@/design-system';

import { AuthBackdrop } from '../components/AuthBackdrop';

/** A1 — pick a role, then enter its PIN. */
export function RoleSelectScreen() {
  const { t } = useTranslation('auth');
  const { t: tc } = useTranslation();
  return (
    <AuthBackdrop maxWidth={layout.maxContentMedium} testID="role-select">
      <Text variant="display" accessibilityRole="header">
        {tc('appName')}
      </Text>
      <Text variant="bodyLg" weight="regular" tone="secondary" style={styles.subtitle}>
        {t('pickRole')}
      </Text>
      <View style={styles.list}>
        {ROLES.map((role) => (
          <RoleCard
            key={role}
            role={role}
            title={tc(`roles.${role}`)}
            description={tc(`roleDescriptions.${role}`)}
          />
        ))}
      </View>
    </AuthBackdrop>
  );
}

function RoleCard({
  role,
  title,
  description,
}: {
  role: Role;
  title: string;
  description: string;
}) {
  const { theme } = useUnistyles();
  return (
    <Pressable
      onPress={() => navigation.navigate(PATHS.pin(role))}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}`}
      style={styles.card}
      testID={`role-${role}`}
    >
      <Tile label={ROLE_TAGS[role]} color={theme.colors.role[role].tile} size={theme.size.tileLg} />
      <View style={styles.cardText}>
        <Text variant="titleSm">{title}</Text>
        <Text variant="footnote" tone="secondary" style={styles.cardDescription}>
          {description}
        </Text>
      </View>
      <Icon name="chevronRight" size={22} color={theme.colors.text.tertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  subtitle: { marginTop: theme.space[6], marginBottom: theme.space[28] },
  list: { gap: theme.space[12] },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[16],
    paddingVertical: theme.space[18],
    paddingHorizontal: theme.space[20],
    borderRadius: theme.radius.xl,
    borderWidth: theme.size.border,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface[1],
  },
  cardText: { flex: 1, minWidth: 0 },
  cardDescription: { marginTop: theme.space[2] },
}));
