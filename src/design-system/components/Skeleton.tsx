import { useEffect } from 'react';
import { type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { RadiusToken } from '../tokens/radius';

export interface SkeletonProps {
  width?: DimensionValue;
  height: number;
  radius?: RadiusToken;
  circle?: boolean;
}

/** Placeholder block with a soft pulse. Hidden from screen readers. */
export function Skeleton({ width = '100%', height, radius = 'sm', circle }: SkeletonProps) {
  const { theme } = useUnistyles();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.block,
        {
          width: circle ? height : width,
          height,
          borderRadius: circle ? height / 2 : theme.radius[radius],
        },
        animated,
      ]}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  block: { backgroundColor: theme.colors.surface[2] },
}));
