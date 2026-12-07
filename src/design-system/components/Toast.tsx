import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeOut, Keyframe } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useOverlayStore } from './overlays';
import { Pressable } from './Pressable';
import { Text } from './Text';
import { useDeviceLayout } from '../hooks/useDeviceLayout';
import { Icon } from '../icons/Icon';

/** Global toast host. Mount once near the root, above navigation. */
export function ToastHost() {
  const current = useOverlayStore((s) => s.toast);
  const { theme } = useUnistyles();
  const { isTablet } = useDeviceLayout();

  useEffect(() => {
    if (!current) return;
    const t = setTimeout(
      () => useOverlayStore.setState((s) => (s.toast?.id === current.id ? { toast: null } : s)),
      current.durationMs ?? theme.motion.duration.toastVisible,
    );
    return () => clearTimeout(t);
  }, [current, theme.motion.duration.toastVisible]);

  if (!current) return null;
  const [x1, y1, x2, y2] = theme.motion.easing.emphasized;
  const entering = new Keyframe({
    0: {
      opacity: 0,
      transform: [
        { translateY: theme.motion.distance.toastIn },
        { scale: theme.motion.distance.toastScale },
      ],
    },
    100: {
      opacity: 1,
      transform: [{ translateY: 0 }, { scale: 1 }],
      easing: Easing.bezier(x1, y1, x2, y2),
    },
  }).duration(theme.motion.duration.toastIn);
  const isError = current.tone === 'error';
  const accent = isError ? theme.colors.status.danger.fg : theme.colors.status.success.fg;

  return (
    <View pointerEvents="box-none" style={styles.host(isTablet)}>
      <Animated.View
        key={current.id}
        entering={entering}
        exiting={FadeOut.duration(150)}
        style={[
          styles.toast,
          {
            borderColor: accent,
            backgroundColor: isError ? theme.colors.toast.errorBg : theme.colors.toast.bg,
          },
        ]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        testID="toast"
      >
        <View style={[styles.icon, { backgroundColor: accent }]}>
          <Icon
            name={isError ? 'alert' : 'tick'}
            size={18}
            color={theme.colors.text.onLight}
            strokeWidth={2.4}
          />
        </View>
        <View style={styles.texts}>
          <Text variant="body" weight="bold" numberOfLines={2}>
            {current.title}
          </Text>
          {current.message ? (
            <Text variant="caption" tone="secondary" numberOfLines={2}>
              {current.message}
            </Text>
          ) : null}
        </View>
        {current.action ? (
          <Pressable
            onPress={() => {
              current.action?.onPress();
              useOverlayStore.setState({ toast: null });
            }}
            accessibilityRole="button"
            style={styles.action}
            testID="toast-action"
          >
            <Text variant="body" weight="bold" color={accent}>
              {current.action.label}
            </Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  host: (isTablet: boolean) => ({
    position: 'absolute',
    left: theme.space[14] + rt.insets.left,
    right: theme.space[14] + rt.insets.right,
    bottom:
      (isTablet ? theme.layout.toastOffsetTablet : theme.layout.toastOffsetPhone) +
      rt.insets.bottom,
    alignItems: 'center',
    zIndex: theme.zIndex.toast,
  }),
  toast: {
    width: '100%',
    maxWidth: theme.layout.maxContentMedium,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[12],
    borderWidth: theme.size.borderStrong,
    borderRadius: theme.radius.xl,
    paddingVertical: theme.space[12],
    paddingHorizontal: theme.space[14],
    ...theme.shadow.toast,
  },
  icon: {
    width: theme.size.toastIcon,
    height: theme.size.toastIcon,
    borderRadius: theme.size.toastIcon / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, minWidth: 0 },
  action: {
    paddingHorizontal: theme.space[8],
    minHeight: theme.size.hitMin,
    justifyContent: 'center',
  },
}));
