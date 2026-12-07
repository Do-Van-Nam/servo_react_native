import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Text } from './Text';

export interface AvatarProps {
  initials: string;
  /** Background, usually `theme.colors.role[role].avatar`. */
  color?: string;
  size?: number;
  accessibilityLabel?: string;
}

/** Round initials avatar (top bar 34, staff list 44). Text is always dark, as in the design. */
export function Avatar({ initials, color, size, accessibilityLabel }: AvatarProps) {
  const { theme } = useUnistyles();
  const d = size ?? theme.size.avatarSm;
  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.avatar,
        {
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color ?? theme.colors.brand.light,
        },
      ]}
    >
      <Text
        variant={d > 40 ? 'bodySm' : 'caption'}
        weight="heavy"
        style={styles.text}
        maxFontSizeMultiplier={1}
      >
        {initials}
      </Text>
    </View>
  );
}

/** Rounded-square tile with a short tag (role "WT", table "B02", rank "1"). */
export function Tile({
  label,
  color,
  size,
  textColor,
}: {
  label: string;
  color: string;
  size?: number;
  textColor?: string;
}) {
  const { theme } = useUnistyles();
  const d = size ?? theme.size.tileMd;
  const r =
    d >= 64
      ? theme.radius.xl
      : d >= 52
        ? theme.radius.md
        : d <= 24
          ? theme.radius.xs
          : theme.radius.sm;
  const variant = d >= 64 ? 'titleLg' : d >= 52 ? 'titleSm' : d <= 24 ? 'micro' : 'bodySm';
  return (
    <View style={[styles.tile, { width: d, height: d, borderRadius: r, backgroundColor: color }]}>
      <Text
        variant={variant}
        weight="heavy"
        color={textColor ?? theme.colors.text.onBrand}
        maxFontSizeMultiplier={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  text: { color: theme.colors.text.onLight },
  tile: { alignItems: 'center', justifyContent: 'center' },
}));
