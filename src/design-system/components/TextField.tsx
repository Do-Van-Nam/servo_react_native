import { useState, type ComponentRef, type Ref } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Text } from './Text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  helper?: string;
  testID?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** Form input: uppercase label, surface.2 field with 1.5 border, radius 16, padding 16. */
export function TextField({
  label,
  error,
  helper,
  testID,
  editable = true,
  onFocus,
  onBlur,
  ref,
  ...rest
}: TextFieldProps) {
  const { theme } = useUnistyles();
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? theme.colors.status.danger.fg
    : focused
      ? theme.colors.brand.strong
      : theme.colors.border.input;
  return (
    <View style={styles.wrapper}>
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <TextInput
        ref={ref}
        testID={testID}
        editable={editable}
        accessibilityLabel={label}
        accessibilityHint={error ?? helper}
        placeholderTextColor={theme.colors.text.tertiary}
        selectionColor={theme.colors.brand.light}
        maxFontSizeMultiplier={1.3}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, { borderColor }, !editable && styles.disabled]}
        {...rest}
      />
      {error ? (
        <Text
          variant="caption"
          color={theme.colors.status.danger.fg}
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : helper ? (
        <Text variant="caption" tone="tertiary">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  wrapper: { gap: theme.space[8] },
  input: {
    ...theme.typography.bodyLg,
    fontWeight: '400',
    color: theme.colors.text.primary,
    backgroundColor: theme.colors.surface[2],
    borderWidth: theme.size.borderStrong,
    borderRadius: theme.radius.md,
    padding: theme.space[16],
    minHeight: theme.size.hitMin + 12,
  },
  disabled: { opacity: 0.6 },
}));
