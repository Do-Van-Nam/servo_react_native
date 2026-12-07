import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { PATHS, toHref } from '@/core/navigation';
import { EmptyState } from '@/design-system';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <EmptyState
        icon="alert"
        title={t('notFound.title')}
        message={t('notFound.message')}
        actionLabel={t('notFound.action')}
        onAction={() => router.replace(toHref(PATHS.root))}
        testID="not-found"
      />
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  root: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.layout.contentHorizontal,
    paddingTop: rt.insets.top,
    backgroundColor: theme.colors.bg.app,
  },
}));
