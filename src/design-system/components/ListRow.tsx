import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pressable } from './Pressable';
import { Text } from './Text';
import { Icon } from '../icons/Icon';

import type { ReactNode } from 'react';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  /** Shows a chevron when pressable and no trailing content is given. */
  chevron?: boolean;
  testID?: string;
  accessibilityHint?: string;
  /** Background level: 1 on screens (default), 2 inside a sheet whose background is surface 1. */
  surface?: 1 | 2;
}

/** Row on surface.1 (radius 16, padding 14×16) — design's list view rows. */
export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  chevron = true,
  testID,
  accessibilityHint,
  surface = 1,
}: ListRowProps) {
  const { theme } = useUnistyles();
  const content = (
    <>
      {leading}
      <View style={styles.texts}>
        <Text variant="bodyLg" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ??
        (onPress && chevron ? (
          <Icon name="chevronRight" size={20} color={theme.colors.text.tertiary} />
        ) : null)}
    </>
  );
  if (!onPress) {
    return (
      <View style={[styles.row, surface === 2 && styles.raised]} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      testID={testID}
      style={[styles.row, surface === 2 && styles.raised]}
    >
      {content}
    </Pressable>
  );
}

export function Divider({ spacing = 12 }: { spacing?: 0 | 8 | 12 | 16 }) {
  return <View style={styles.divider(spacing)} />;
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[14],
    backgroundColor: theme.colors.surface[1],
    borderRadius: theme.radius.md,
    paddingVertical: theme.space[14],
    paddingHorizontal: theme.space[16],
    minHeight: theme.size.hitMin + 16,
  },
  raised: { backgroundColor: theme.colors.surface[2] },
  texts: { flex: 1, minWidth: 0, gap: theme.space[2] },
  divider: (spacing: number) => ({
    height: 1,
    backgroundColor: theme.colors.surface[3],
    marginVertical: spacing,
  }),
}));
