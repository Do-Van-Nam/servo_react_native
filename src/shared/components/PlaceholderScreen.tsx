import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { EmptyState, Screen } from '@/design-system';

import { ScreenHeader } from './ScreenHeader';

/** Route stand-in used while a feature screen is being built (see docs/DESIGN_ANALYSIS.md §7). */
export function PlaceholderScreen({ title, back }: { title: string; back?: boolean }) {
  return (
    <View style={styles.root}>
      <ScreenHeader title={title} back={back} />
      <Screen>
        <EmptyState title={title} icon="grid" dashed />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
}));
