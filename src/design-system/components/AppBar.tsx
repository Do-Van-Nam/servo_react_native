import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { IconButton } from './IconButton';
import { Text } from './Text';

import type { ReactNode } from 'react';

export interface AppBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  right?: ReactNode;
}

/** Top bar: optional round back button, title 20/700 + subtitle, right slot. Safe-area aware. */
export function AppBar({ title, subtitle, onBack, backLabel = 'Back', right }: AppBarProps) {
  return (
    <View style={styles.bar}>
      {onBack ? (
        <IconButton
          icon="chevronLeft"
          accessibilityLabel={backLabel}
          onPress={onBack}
          size={36}
          testID="appbar-back"
        />
      ) : null}
      <View style={styles.titles}>
        <Text variant="titleMd" numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="tertiary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[12],
    paddingTop: theme.space[16] + rt.insets.top,
    paddingBottom: theme.space[12],
    paddingLeft: theme.space[18] + rt.insets.left,
    paddingRight: theme.space[18] + rt.insets.right,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.subtle,
    backgroundColor: theme.colors.bg.app,
  },
  titles: { flex: 1, minWidth: 0 },
  right: { flexDirection: 'row', alignItems: 'center', gap: theme.space[8] },
}));
