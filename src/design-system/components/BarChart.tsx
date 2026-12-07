import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Text } from './Text';

export interface BarDatum {
  label: string;
  value: number;
}

/** Vertical bar chart (150 high, radius 8/8/4/4, tallest bar highlighted). */
export function BarChart({
  data,
  accessibilityLabel,
}: {
  data: readonly BarDatum[];
  accessibilityLabel?: string;
}) {
  const { theme } = useUnistyles();
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <View style={styles.bars}>
        {data.map((d) => (
          <Bar
            key={d.label}
            ratio={Math.max(d.value / max, 0.06)}
            color={d.value === max ? theme.colors.brand.strong : theme.colors.brand.default}
          />
        ))}
      </View>
      <View style={styles.labels}>
        {data.map((d) => (
          <Text key={d.label} variant="micro" tone="tertiary" align="center" style={styles.label}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

function Bar({ ratio, color }: { ratio: number; color: string }) {
  const { theme } = useUnistyles();
  const h = useSharedValue(0);
  useEffect(() => {
    h.value = withTiming(ratio, { duration: theme.motion.duration.progress, easing: Easing.ease });
  }, [ratio, h, theme.motion.duration.progress]);
  const style = useAnimatedStyle(() => ({ height: `${h.value * 100}%` }));
  return (
    <View style={styles.barSlot}>
      <Animated.View style={[styles.bar, { backgroundColor: color }, style]} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { gap: theme.space[8] },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: theme.size.chartHeight,
    gap: theme.space[8],
  },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: {
    width: '100%',
    borderTopLeftRadius: theme.radius.xs,
    borderTopRightRadius: theme.radius.xs,
    borderBottomLeftRadius: theme.radius.bar,
    borderBottomRightRadius: theme.radius.bar,
  },
  labels: { flexDirection: 'row', gap: theme.space[8] },
  label: { flex: 1 },
}));
