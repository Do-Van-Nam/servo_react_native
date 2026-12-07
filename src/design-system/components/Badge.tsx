import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pulse } from './Pulse';
import { Text } from './Text';

export interface BadgeProps {
  count: number;
  size?: 'sm' | 'lg';
  pulse?: boolean;
  /** Hidden when count is 0. */
  accessibilityLabel?: string;
}

/** Green count pill (tab bar / sidebar). */
export function Badge({ count, size = 'sm', pulse = false, accessibilityLabel }: BadgeProps) {
  const { theme } = useUnistyles();
  if (count <= 0) return null;
  const h = size === 'lg' ? theme.size.badgeLg : theme.size.badge;
  const pill = (
    <View
      accessibilityLabel={accessibilityLabel ?? String(count)}
      style={[styles.badge, { minWidth: h, height: h, borderRadius: h / 2 }]}
    >
      <Text
        variant={size === 'lg' ? 'caption' : 'micro'}
        weight="heavy"
        color={theme.colors.text.onLight}
        maxFontSizeMultiplier={1}
      >
        {count > 99 ? '99+' : String(count)}
      </Text>
    </View>
  );
  return pulse ? (
    <Pulse borderRadius={h / 2} active>
      {pill}
    </Pulse>
  ) : (
    pill
  );
}

const styles = StyleSheet.create((theme) => ({
  badge: {
    backgroundColor: theme.colors.status.success.fg,
    paddingHorizontal: theme.space[6],
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export function StatusDot({ color, size }: { color: string; size?: number }) {
  const { theme } = useUnistyles();
  const d = size ?? theme.size.statusDot;
  return <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: color }} />;
}
