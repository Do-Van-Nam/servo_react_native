import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { logger } from '@/core/logger';
import { useOtaUpdate } from '@/core/updates';
import { Button, Icon, Text } from '@/design-system';

import type { ReactNode } from 'react';

/** Blocks the app when a mandatory OTA update has been downloaded. */
export function ForceUpdateGate({ children }: { children: ReactNode }) {
  const { state, apply } = useOtaUpdate(logger);
  const { t } = useTranslation();
  if (state !== 'forced' && state !== 'applying') return children;
  return (
    <View style={styles.root} testID="force-update">
      <Icon name="alert" size={40} />
      <Text variant="titleXl" align="center">
        {t('update.title')}
      </Text>
      <Text variant="bodySm" tone="secondary" align="center">
        {t('update.message')}
      </Text>
      <Button
        label={state === 'applying' ? t('update.downloading') : t('update.action')}
        loading={state === 'applying'}
        size="lg"
        fullWidth
        onPress={() => void apply()}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space[14],
    padding: theme.space[28],
    backgroundColor: theme.colors.bg.app,
  },
}));
