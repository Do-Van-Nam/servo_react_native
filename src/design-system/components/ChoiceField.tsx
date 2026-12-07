import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Chip } from './Chip';
import { Text } from './Text';

export interface ChoiceOption<T> {
  value: T;
  label: string;
}

export interface ChoiceFieldProps<T> {
  label: string;
  options: readonly ChoiceOption<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  error?: string;
  testID?: string;
}

/** Label + wrapping chip group (single choice). */
export function ChoiceField<T extends string | number | boolean>({
  label,
  options,
  value,
  onChange,
  error,
  testID,
}: ChoiceFieldProps<T>) {
  const { theme } = useUnistyles();
  return (
    <View
      style={styles.wrapper}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      testID={testID}
    >
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <View style={styles.options}>
        {options.map((o) => (
          <Chip
            key={String(o.value)}
            label={o.label}
            selected={o.value === value}
            onPress={() => onChange(o.value)}
            testID={testID ? `${testID}-${String(o.value)}` : undefined}
          />
        ))}
      </View>
      {error ? (
        <Text variant="caption" color={theme.colors.status.danger.fg}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  wrapper: { gap: theme.space[8] },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[8] },
}));
