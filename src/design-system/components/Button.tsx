import { ActivityIndicator, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pressable } from './Pressable';
import { Pulse } from './Pulse';
import { Text } from './Text';
import { Icon } from '../icons/Icon';

import type { IconName } from '../icons/glyphs';
import type { ReactNode } from 'react';

export type ButtonVariant =
  'primary' | 'brand' | 'secondary' | 'outline' | 'danger' | 'success' | 'warning' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  /** Pulsing ring (design: "Đã mang ra bàn"). */
  pulse?: boolean;
  /** Overrides the label for screen readers. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  trailing?: ReactNode;
  flex?: number;
}

/** Pill button. Every action in the design is a pill (radius 999). */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  pulse = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
  trailing,
  flex,
}: ButtonProps) {
  const { theme } = useUnistyles();
  const inactive = disabled || loading;
  styles.useVariants({ variant: inactive ? 'disabled' : variant, size });
  const fg = foreground(theme.colors, inactive ? 'disabled' : variant);

  const button = (
    <Pressable
      haptic={variant === 'primary' || variant === 'success'}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      testID={testID}
      style={[styles.base, fullWidth && styles.fullWidth, flex !== undefined && { flex }]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 20} color={fg} /> : null}
          <Text
            variant={size === 'sm' ? 'caption' : 'body'}
            weight="bold"
            color={fg}
            numberOfLines={1}
          >
            {label}
          </Text>
          {trailing}
        </View>
      )}
    </Pressable>
  );

  if (!pulse || inactive) return button;
  return (
    <Pulse borderRadius={theme.radius.pill} style={fullWidth ? styles.fullWidth : undefined}>
      {button}
    </Pulse>
  );
}

type ColorsOf = ReturnType<typeof useUnistyles>['theme']['colors'];
const foreground = (c: ColorsOf, v: ButtonVariant | 'disabled'): string => {
  switch (v) {
    case 'primary':
      return c.action.primaryFg;
    case 'brand':
      return c.text.onBrand;
    case 'secondary':
    case 'outline':
    case 'ghost':
      return c.text.primary;
    case 'danger':
      return c.status.danger.fg;
    case 'success':
      return c.status.success.on;
    case 'warning':
      return c.status.warning.on;
    case 'disabled':
      return c.action.disabledFg;
  }
};

const styles = StyleSheet.create((theme) => ({
  base: {
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.size.hitMin,
    variants: {
      variant: {
        primary: { backgroundColor: theme.colors.action.primaryBg },
        brand: { backgroundColor: theme.colors.brand.default },
        secondary: { backgroundColor: theme.colors.surface[2] },
        outline: {
          backgroundColor: 'transparent',
          borderWidth: theme.size.borderStrong,
          borderColor: theme.colors.border.strong,
        },
        danger: { backgroundColor: theme.colors.status.danger.bg },
        success: { backgroundColor: theme.colors.status.success.fg },
        warning: { backgroundColor: theme.colors.status.warning.fg },
        ghost: { backgroundColor: 'transparent' },
        disabled: { backgroundColor: theme.colors.action.disabledBg },
      },
      size: {
        sm: { paddingVertical: theme.space[8], paddingHorizontal: theme.space[14], minHeight: 36 },
        md: { paddingVertical: 13, paddingHorizontal: theme.space[20] },
        lg: { paddingVertical: theme.space[18], paddingHorizontal: theme.space[22] },
      },
    },
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: theme.space[8] },
  fullWidth: { alignSelf: 'stretch' },
}));
