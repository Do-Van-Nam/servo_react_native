import { useEffect, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

interface PulseProps {
  active?: boolean;
  /** Ring color (defaults to success green, as in the design). */
  color?: string;
  borderRadius: number;
  children: ReactNode;
  style?: ViewStyle;
}

/** Expanding ring behind its child — the design's `svPulse` (1.8s, 0 → 8px, fading). */
export function Pulse({ active = true, color, borderRadius, children, style }: PulseProps) {
  const { theme } = useUnistyles();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }
    progress.value = withRepeat(
      withTiming(1, { duration: theme.motion.duration.pulse, easing: Easing.out(Easing.ease) }),
      -1,
      false,
    );
    return () => cancelAnimation(progress);
  }, [active, progress, theme.motion.duration.pulse]);

  const ring = theme.motion.distance.pulseRing;
  const ringStyle = useAnimatedStyle(() => ({
    opacity: active ? 0.55 * (1 - progress.value) : 0,
    top: -ring * progress.value,
    bottom: -ring * progress.value,
    left: -ring * progress.value,
    right: -ring * progress.value,
  }));

  return (
    <View style={style}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            borderRadius: borderRadius + ring,
            backgroundColor: color ?? theme.colors.status.success.fg,
          },
          ringStyle,
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute' },
});
