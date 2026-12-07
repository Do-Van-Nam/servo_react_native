import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pressable } from './Pressable';
import { Text } from './Text';
import { Icon } from '../icons/Icon';

import type { IconName } from '../icons/glyphs';

export type IconButtonVariant = 'secondary' | 'muted' | 'brand' | 'success' | 'ghost';

export interface IconButtonProps {
  icon?: IconName;
  /** Text glyph instead of an icon (e.g. a quantity "2"). */
  label?: string;
  onPress?: () => void;
  accessibilityLabel: string;
  variant?: IconButtonVariant;
  shape?: 'circle' | 'rounded';
  size?: number;
  disabled?: boolean;
  testID?: string;
}

export function IconButton({
  icon,
  label,
  onPress,
  accessibilityLabel,
  variant = 'secondary',
  shape = 'circle',
  size = 36,
  disabled,
  testID,
}: IconButtonProps) {
  const { theme } = useUnistyles();
  const fg = {
    secondary: theme.colors.text.primary,
    muted: theme.colors.text.tertiary,
    brand: theme.colors.text.onBrand,
    success: theme.colors.status.success.on,
    ghost: theme.colors.text.secondary,
  }[variant];
  const bg = {
    secondary: theme.colors.surface[2],
    muted: theme.colors.surface[3],
    brand: theme.colors.brand.default,
    success: theme.colors.status.success.fg,
    ghost: 'transparent',
  }[variant];
  const radius = shape === 'circle' ? size / 2 : size >= 48 ? theme.radius.md : theme.radius.sm;
  const hit = Math.max(0, (theme.size.hitMin - size) / 2);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      haptic
      hitSlop={hit}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      testID={testID}
      style={[styles.base(size), { backgroundColor: bg, borderRadius: radius }]}
    >
      {label !== undefined ? (
        <Text variant="titleSm" weight="heavy" color={fg}>
          {label}
        </Text>
      ) : icon ? (
        <Icon name={icon} size={Math.round(size * 0.5)} color={fg} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: (size: number) => ({
    width: size,
    height: size,
    alignItems: 'center',
    justifyContent: 'center',
  }),
});
