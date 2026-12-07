import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pressable } from './Pressable';
import { Text } from './Text';

import type { ToneColors } from '../theme/semantic';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** `brand` = category/table chips, `note` = gold cart note chips. */
  tone?: 'brand' | 'note';
  size?: 'sm' | 'md';
  /** Surface behind unselected chips (cart notes sit on surface.2, so they use surface.3). */
  surface?: 2 | 3;
  testID?: string;
}

/** Selectable pill. */
export function Chip({
  label,
  selected = false,
  onPress,
  tone = 'brand',
  size = 'md',
  surface = 2,
  testID,
}: ChipProps) {
  const { theme } = useUnistyles();
  const activeBg = tone === 'note' ? theme.colors.note.bg : theme.colors.brand.default;
  const activeFg = tone === 'note' ? theme.colors.note.fg : theme.colors.text.onBrand;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={testID}
      style={[
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        { backgroundColor: selected ? activeBg : theme.colors.surface[surface] },
      ]}
    >
      <Text
        variant={size === 'sm' ? 'caption' : 'body'}
        weight="semibold"
        color={selected ? activeFg : theme.colors.text.secondary}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export interface StatusChipProps {
  label: string;
  tone: ToneColors;
  size?: 'sm' | 'md';
}

/** Non-interactive status pill (table / order / stock state). */
export function StatusChip({ label, tone, size = 'sm' }: StatusChipProps) {
  return (
    <View style={[styles.status, size === 'md' && styles.statusMd, { backgroundColor: tone.chip }]}>
      <Text
        variant={size === 'md' ? 'bodySm' : 'caption'}
        weight="bold"
        color={tone.fg}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  base: {
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  md: { paddingVertical: 11, paddingHorizontal: theme.space[18], minHeight: theme.size.hitMin },
  sm: { paddingVertical: theme.space[8], paddingHorizontal: theme.space[12], minHeight: 34 },
  status: {
    borderRadius: theme.radius.pill,
    paddingVertical: theme.space[4],
    paddingHorizontal: theme.space[10],
    alignSelf: 'flex-start',
  },
  statusMd: { paddingVertical: theme.space[6], paddingHorizontal: theme.space[12] },
}));
