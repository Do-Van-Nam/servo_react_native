import { View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Text } from './Text';
import { Icon } from '../icons/Icon';

import type { IconName } from '../icons/glyphs';

export interface BannerProps {
  visible: boolean;
  message: string;
  icon?: IconName;
  tone?: 'danger' | 'warning';
}

/** Status strip overlaid at the top of the window, under the status bar (offline, OTA). */
export function Banner({ visible, message, icon = 'wifiOff', tone = 'danger' }: BannerProps) {
  const { theme } = useUnistyles();
  if (!visible) return null;
  const c = theme.colors.status[tone];
  return (
    <Animated.View
      entering={FadeInUp}
      exiting={FadeOutUp}
      style={[styles.wrap, { backgroundColor: c.bg, borderColor: c.border }]}
    >
      <View style={styles.row} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Icon name={icon} size={18} color={c.fg} />
        <Text variant="caption" weight="semibold" color={c.fg} style={styles.flex}>
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: rt.insets.top + theme.space[6],
    paddingBottom: theme.space[8],
    paddingHorizontal: theme.space[18],
    borderBottomWidth: 1,
    zIndex: theme.zIndex.offlineBanner,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space[8] },
  flex: { flex: 1 },
}));
