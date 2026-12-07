import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

export interface ProgressSegment {
  value: number;
  color: string;
}

/** Horizontal 8px bar. One segment = progress; several = stacked distribution (table status). */
export function ProgressBar({
  segments,
  accessibilityLabel,
}: {
  segments: readonly ProgressSegment[];
  accessibilityLabel?: string;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
    >
      {segments.map((s, i) => (
        <Segment key={`${s.color}-${i}`} ratio={s.value / total} color={s.color} />
      ))}
    </View>
  );
}

function Segment({ ratio, color }: { ratio: number; color: string }) {
  const { theme } = useUnistyles();
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(ratio, { duration: theme.motion.duration.progress, easing: Easing.ease });
  }, [ratio, w, theme.motion.duration.progress]);
  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[styles.segment, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create((theme) => ({
  track: {
    flexDirection: 'row',
    height: theme.size.progressBar,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface[2],
  },
  segment: { height: '100%' },
}));
