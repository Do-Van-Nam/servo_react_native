import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useInfra } from '@/composition';
import { PATHS, toHref } from '@/core/navigation';
import { Button, Icon, Text, toast } from '@/design-system';

import { usePermissionState } from '../hooks/use-permission-state';

/**
 * Explains why notifications matter before the OS prompt (X2). Once refused, the OS will not ask
 * again, so the screen switches to "open Settings".
 */
export function NotificationPermissionScreen() {
  const { t } = useTranslation('notifications');
  const { theme } = useUnistyles();
  const router = useRouter();
  const { notifications } = useInfra();
  const { state, request, openSettings } = usePermissionState();
  const [asking, setAsking] = useState(false);

  useEffect(() => notifications.markPrimerShown(), [notifications]);

  const close = () => (router.canGoBack() ? router.back() : router.replace(toHref(PATHS.root)));

  const allow = async () => {
    setAsking(true);
    const next = await request();
    setAsking(false);
    if (next === 'granted') {
      toast.success(t('enabled'));
      close();
    }
  };

  const denied = state === 'denied';
  return (
    <View style={styles.root} testID="notification-permission">
      <View style={styles.body}>
        <View style={styles.iconCircle}>
          <Icon
            name={denied ? 'alert' : 'bell'}
            size={theme.size.toastIcon}
            color={denied ? theme.colors.status.attention.fg : theme.colors.brand.onSoft}
          />
        </View>
        <Text variant="titleXl" align="center" accessibilityRole="header">
          {denied ? t('deniedTitle') : t('primerTitle')}
        </Text>
        <Text variant="body" tone="secondary" align="center">
          {denied ? t('deniedMessage') : t('primerMessage')}
        </Text>
      </View>
      <View style={styles.actions}>
        {denied ? (
          <Button
            label={t('openSettings')}
            size="lg"
            fullWidth
            onPress={() => void openSettings()}
            testID="permission-open-settings"
          />
        ) : (
          <Button
            label={t('primerAllow')}
            size="lg"
            fullWidth
            loading={asking}
            onPress={() => void allow()}
            testID="permission-allow"
          />
        )}
        <Button
          label={t('primerLater')}
          variant="ghost"
          size="lg"
          fullWidth
          onPress={close}
          testID="permission-later"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  root: {
    flex: 1,
    justifyContent: 'space-between',
    alignSelf: 'center',
    width: '100%',
    maxWidth: theme.layout.maxContentForm,
    paddingHorizontal: theme.layout.contentHorizontal,
    paddingTop: theme.space[36],
    paddingBottom: theme.space[22] + rt.insets.bottom,
    backgroundColor: theme.colors.bg.app,
  },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.space[14] },
  iconCircle: {
    width: theme.size.receiptTick,
    height: theme.size.receiptTick,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.brand.soft,
    marginBottom: theme.space[8],
  },
  actions: { gap: theme.space[10] },
}));
