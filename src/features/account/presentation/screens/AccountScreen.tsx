import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useSessionUser } from '@/core/auth';
import { isDev } from '@/core/config';
import { navigation, PATHS } from '@/core/navigation';
import { initials } from '@/core/utils';
import {
  Avatar,
  Button,
  dialog,
  Icon,
  ListRow,
  SegmentedControl,
  setThemePreference,
  Text,
  THEME_PREFERENCES,
  useThemePreference,
} from '@/design-system';
import { useSignOut } from '@/features/auth';
import { LanguageSwitch } from '@/shared';

/** X1 — account sheet: who is signed in, language, theme, notifications, sign out. */
export function AccountScreen() {
  const { t } = useTranslation('account');
  const { t: tc } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const user = useSessionUser();
  const themePreference = useThemePreference();
  const { signOut, signingOut } = useSignOut();
  const version = Constants.expoConfig?.version ?? '—';

  /** Closes the sheet first so the next screen is not stacked above it. */
  const openFromSheet = (path: string) => {
    if (router.canGoBack()) router.back();
    navigation.navigate(path);
  };

  const confirmSignOut = async () => {
    const confirmed = await dialog.confirm({
      title: t('logoutConfirm'),
      message: t('logoutMessage'),
      confirmLabel: t('logout'),
      cancelLabel: tc('cancel'),
      destructive: true,
    });
    if (confirmed) await signOut();
  };

  const iconSize = theme.size.sidebarIcon;
  const iconColor = theme.colors.text.secondary;

  return (
    <ScrollView contentContainerStyle={styles.content} testID="account">
      <Text variant="titleLg" accessibilityRole="header" style={styles.title}>
        {t('title')}
      </Text>

      {user ? (
        <View style={styles.user} testID="account-user">
          <Avatar
            initials={initials(user.name)}
            color={theme.colors.role[user.role].avatar}
            size={theme.size.avatarMd}
          />
          <View style={styles.userText}>
            <Text variant="bodyLg" weight="bold" numberOfLines={1}>
              {user.name}
            </Text>
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {`${tc(`roles.${user.role}`)} · ${t('shift', {
                shift: tc(`shifts.${user.shift}`),
                hours: user.shiftHours,
              })}`}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.rows}>
        <ListRow
          title={t('language')}
          leading={<Icon name="globe" size={iconSize} color={iconColor} />}
          trailing={<LanguageSwitch />}
          chevron={false}
          surface={2}
        />
        <View style={styles.themeBlock}>
          <View style={styles.themeHeader}>
            <Icon name="moon" size={iconSize} color={iconColor} />
            <Text variant="bodyLg">{t('theme')}</Text>
          </View>
          <SegmentedControl
            options={THEME_PREFERENCES.map((value) => ({ value, label: t(`themes.${value}`) }))}
            value={themePreference}
            onChange={setThemePreference}
            accessibilityLabel={t('theme')}
            testID="account-theme"
          />
        </View>
        <ListRow
          title={t('notifications')}
          leading={<Icon name="bell" size={iconSize} color={iconColor} />}
          onPress={() => openFromSheet(PATHS.notificationSettings)}
          surface={2}
          testID="account-notifications"
        />
        {isDev ? (
          <ListRow
            title={t('designSystem')}
            leading={<Icon name="grid" size={iconSize} color={iconColor} />}
            onPress={() => openFromSheet(PATHS.designSystem)}
            surface={2}
            testID="account-design-system"
          />
        ) : null}
      </View>

      <Button
        label={t('logout')}
        variant="danger"
        size="lg"
        icon="logout"
        fullWidth
        loading={signingOut}
        onPress={() => void confirmSignOut()}
        testID="account-logout"
      />
      <Text
        variant="caption"
        tone="tertiary"
        align="center"
        style={styles.version}
        testID="account-version"
      >
        {t('version', { version })}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    paddingTop: theme.space[22],
    paddingHorizontal: theme.space[20],
    paddingBottom: theme.space[24] + rt.insets.bottom,
  },
  title: { marginBottom: theme.space[18] },
  user: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[12],
    marginBottom: theme.space[18],
  },
  userText: { flex: 1, minWidth: 0 },
  rows: { gap: theme.space[10], marginBottom: theme.space[22] },
  themeBlock: {
    gap: theme.space[12],
    paddingVertical: theme.space[14],
    paddingHorizontal: theme.space[16],
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface[2],
  },
  themeHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.space[12] },
  version: { marginTop: theme.space[14] },
}));
