import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useSessionUser } from '@/core/auth';
import { useErrorMessage } from '@/core/error';
import {
  Button,
  ErrorView,
  Icon,
  ListRow,
  Screen,
  Skeleton,
  StatusChip,
  Text,
  Toggle,
} from '@/design-system';
import { ScreenHeader } from '@/shared';

import { prefKeysForRole } from '../../domain';
import { useNotificationPrefs, useSetNotificationPref } from '../hooks/use-notification-prefs';
import { usePermissionState } from '../hooks/use-permission-state';

/** Per-type opt-ins (stored server-side) plus the OS permission status (X3). */
export function NotificationSettingsScreen() {
  const { t } = useTranslation('notifications');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const errorMessage = useErrorMessage();
  const user = useSessionUser();
  const permission = usePermissionState();
  const prefs = useNotificationPrefs();
  const setPref = useSetNotificationPref();

  const keys = user ? prefKeysForRole(user.role) : [];
  const granted = permission.state === 'granted';

  const permissionAction =
    permission.state === 'denied' ? (
      <Button
        size="sm"
        variant="secondary"
        label={t('openSettings')}
        onPress={() => void permission.openSettings()}
      />
    ) : (
      <Button
        size="sm"
        label={t('primerAllow')}
        onPress={() => void permission.request()}
        testID="settings-allow"
      />
    );

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('settingsTitle')} subtitle={t('settingsSubtitle')} back plain />
      <Screen
        maxWidth={theme.layout.maxContentWide}
        refreshing={prefs.isRefetching}
        onRefresh={() => {
          permission.refresh();
          void prefs.refetch();
        }}
        contentStyle={styles.content}
        testID="notification-settings"
      >
        <ListRow
          title={t('permission')}
          subtitle={granted ? t('permissionOn') : t('permissionOff')}
          leading={<Icon name="bell" size={theme.size.sidebarIcon} />}
          chevron={false}
          trailing={
            permission.state === null ? null : granted ? (
              <StatusChip label={t('permissionOn')} tone={theme.colors.status.success} />
            ) : (
              permissionAction
            )
          }
        />

        <Text variant="label" weight="semibold" tone="tertiary" style={styles.section}>
          {t('typesSection')}
        </Text>

        {prefs.isPending ? (
          keys.map((key) => <Skeleton key={key} height={68} radius="md" />)
        ) : prefs.isError ? (
          <ErrorView
            compact
            title={te('title')}
            message={errorMessage(prefs.error)}
            retryLabel={tc('retry')}
            onRetry={() => void prefs.refetch()}
          />
        ) : (
          keys.map((key) => (
            <ListRow
              key={key}
              title={t(`types.${key}`)}
              subtitle={t(`typeHints.${key}`)}
              chevron={false}
              trailing={
                <Toggle
                  value={prefs.data[key]}
                  onChange={(enabled) => setPref.mutate({ pref: key, enabled })}
                  accessibilityLabel={t(`types.${key}`)}
                  testID={`pref-${key}`}
                />
              }
            />
          ))
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  content: { gap: theme.space[10] },
  section: { marginTop: theme.space[14], paddingHorizontal: theme.space[4] },
}));
