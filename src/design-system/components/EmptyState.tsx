import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Button } from './Button';
import { Text } from './Text';
import { Icon } from '../icons/Icon';

import type { IconName } from '../icons/glyphs';

export interface EmptyStateProps {
  title: string;
  message?: string;
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
  /** Dashed box (design: empty kitchen column). */
  dashed?: boolean;
  testID?: string;
}

export function EmptyState({
  title,
  message,
  icon,
  actionLabel,
  onAction,
  dashed = false,
  testID,
}: EmptyStateProps) {
  const { theme } = useUnistyles();
  return (
    <View
      style={[styles.root, dashed && styles.dashed]}
      testID={testID}
      accessibilityRole="summary"
    >
      {icon ? <Icon name={icon} size={32} color={theme.colors.text.tertiary} /> : null}
      <Text
        variant={dashed ? 'bodySm' : 'bodyLg'}
        tone={dashed ? 'tertiary' : 'secondary'}
        align="center"
      >
        {title}
      </Text>
      {message ? (
        <Text variant="bodySm" tone="tertiary" align="center">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space[10],
    paddingVertical: theme.space[36],
    paddingHorizontal: theme.space[20],
  },
  dashed: {
    borderWidth: theme.size.borderStrong,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.lg,
    paddingVertical: theme.space[28],
  },
}));
