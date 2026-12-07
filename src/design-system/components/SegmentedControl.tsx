import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pressable } from './Pressable';
import { Text } from './Text';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /**
   * `brand`: indigo active segment on surface.2 track (Map/List, chef filter).
   * `contrast`: compact VI/EN switch, active segment is primary action color.
   */
  variant?: 'brand' | 'contrast';
  accessibilityLabel?: string;
  testID?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = 'brand',
  accessibilityLabel,
  testID,
}: SegmentedControlProps<T>) {
  const { theme } = useUnistyles();
  const compact = variant === 'contrast';
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={[styles.track, compact ? styles.trackCompact : styles.trackFull]}
    >
      {options.map((o) => {
        const active = o.value === value;
        const bg = active
          ? compact
            ? theme.colors.action.primaryBg
            : theme.colors.brand.default
          : 'transparent';
        const fg = active
          ? compact
            ? theme.colors.action.primaryFg
            : theme.colors.text.onBrand
          : theme.colors.text.secondary;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            testID={testID ? `${testID}-${o.value}` : undefined}
            style={[compact ? styles.itemCompact : styles.item, { backgroundColor: bg }]}
          >
            <Text variant={compact ? 'caption' : 'body'} weight="bold" color={fg} numberOfLines={1}>
              {o.count === undefined ? o.label : `${o.label} · ${o.count}`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  track: { flexDirection: 'row', borderRadius: theme.radius.pill },
  trackFull: {
    backgroundColor: theme.colors.surface[2],
    padding: theme.space[4],
    gap: theme.space[4],
  },
  trackCompact: {
    backgroundColor: theme.colors.surface[1],
    padding: theme.space[3],
    gap: theme.space[2],
  },
  item: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: theme.space[10],
    borderRadius: theme.radius.pill,
    alignItems: 'center',
  },
  itemCompact: {
    paddingVertical: theme.space[6],
    paddingHorizontal: 11,
    borderRadius: theme.radius.pill,
    minWidth: 36,
    alignItems: 'center',
  },
}));
