import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Badge } from './Badge';
import { Pressable } from './Pressable';
import { Text } from './Text';
import { Icon } from '../icons/Icon';

import type { IconName } from '../icons/glyphs';
import type { ReactNode } from 'react';

export interface NavItem {
  key: string;
  label: string;
  icon: IconName;
  badge?: number;
  active: boolean;
  onPress: () => void;
  testID?: string;
}

/** Phone bottom tab bar (icon 28 + label 12/600, active white, badge pulses). */
export function TabBar({ items }: { items: readonly NavItem[] }) {
  const { theme } = useUnistyles();
  return (
    <View style={styles.tabBar} accessibilityRole="tablist">
      {items.map((it) => {
        const fg = it.active ? theme.colors.text.primary : theme.colors.text.secondary;
        return (
          <Pressable
            key={it.key}
            onPress={it.onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: it.active }}
            accessibilityLabel={it.badge ? `${it.label}, ${it.badge}` : it.label}
            testID={it.testID}
            style={styles.tab}
          >
            <Icon name={it.icon} size={theme.size.tabIcon} color={fg} />
            <Text variant="caption" weight="semibold" color={fg} numberOfLines={1}>
              {it.label}
            </Text>
            {it.badge ? (
              <View style={styles.tabBadge}>
                <Badge count={it.badge} pulse />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export interface SidebarProps {
  title: string;
  subtitle: string;
  items: readonly NavItem[];
  footer?: ReactNode;
}

/** Tablet sidebar (216 wide): logo + role, nav items with soft-brand active state, user card. */
export function Sidebar({ title, subtitle, items, footer }: SidebarProps) {
  const { theme } = useUnistyles();
  return (
    <View style={styles.sidebar}>
      <View style={styles.sidebarHeader}>
        <Text variant="titleMd" weight="heavy">
          {title}
        </Text>
        <Text variant="caption" tone="tertiary">
          {subtitle}
        </Text>
      </View>
      <View accessibilityRole="tablist" style={styles.sidebarItems}>
        {items.map((it) => {
          const fg = it.active ? theme.colors.text.primary : theme.colors.text.secondary;
          return (
            <Pressable
              key={it.key}
              onPress={it.onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: it.active }}
              accessibilityLabel={it.badge ? `${it.label}, ${it.badge}` : it.label}
              testID={it.testID}
              style={[styles.sidebarItem, it.active && styles.sidebarItemActive]}
            >
              <Icon name={it.icon} size={theme.size.sidebarIcon} color={fg} />
              <Text variant="body" color={fg} style={styles.flex} numberOfLines={1}>
                {it.label}
              </Text>
              {it.badge ? <Badge count={it.badge} size="lg" /> : null}
            </Pressable>
          );
        })}
      </View>
      {footer ? <View style={styles.sidebarFooter}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.bg.app,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.subtle,
    paddingTop: theme.space[8],
    paddingHorizontal: theme.space[6],
    paddingBottom: Math.max(theme.space[12], rt.insets.bottom),
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: theme.space[2],
    paddingVertical: theme.space[2],
    minHeight: theme.size.hitMin,
  },
  tabBadge: { position: 'absolute', top: 2, right: 16 },
  sidebar: {
    width: theme.layout.sidebarWidth + rt.insets.left,
    backgroundColor: theme.colors.bg.sidebar,
    borderRightWidth: 1,
    borderRightColor: theme.colors.border.subtle,
    paddingTop: theme.space[20] + rt.insets.top,
    paddingBottom: theme.space[20] + rt.insets.bottom,
    paddingLeft: theme.space[14] + rt.insets.left,
    paddingRight: theme.space[14],
    gap: theme.space[6],
  },
  sidebarHeader: {
    paddingHorizontal: theme.space[8],
    paddingBottom: theme.space[16],
    gap: theme.space[2],
  },
  sidebarItems: { gap: theme.space[6] },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[12],
    paddingVertical: 13,
    paddingHorizontal: theme.space[14],
    borderRadius: theme.radius.sm,
  },
  sidebarItemActive: { backgroundColor: theme.colors.brand.soft },
  sidebarFooter: { marginTop: 'auto' },
  flex: { flex: 1 },
}));
