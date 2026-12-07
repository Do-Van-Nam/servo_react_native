import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Button } from './Button';
import { Text } from './Text';
import { Icon } from '../icons/Icon';

export interface ErrorViewProps {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  compact?: boolean;
  testID?: string;
}

/** Error state with retry. Copy is passed in (translated by the caller via `useErrorMessage`). */
export function ErrorView({
  title,
  message,
  retryLabel,
  onRetry,
  compact = false,
  testID,
}: ErrorViewProps) {
  const { theme } = useUnistyles();
  return (
    <View
      style={[styles.root, compact && styles.compact]}
      testID={testID}
      accessibilityRole="alert"
    >
      <Icon
        name={compact ? 'alert' : 'wifiOff'}
        size={compact ? 24 : 36}
        color={theme.colors.status.danger.fg}
      />
      <Text variant={compact ? 'body' : 'titleSm'} align="center">
        {title}
      </Text>
      <Text variant="bodySm" tone="secondary" align="center">
        {message}
      </Text>
      {onRetry && retryLabel ? (
        <Button label={retryLabel} onPress={onRetry} variant="primary" testID="error-retry" />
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
    maxWidth: theme.layout.maxContentForm,
    alignSelf: 'center',
  },
  compact: { paddingVertical: theme.space[16] },
}));
