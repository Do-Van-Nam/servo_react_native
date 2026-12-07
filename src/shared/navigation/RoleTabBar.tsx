import { useTranslation } from 'react-i18next';

import { useSessionUser } from '@/core/auth';
import { Sidebar, TabBar, useDeviceLayout, type IconName, type NavItem } from '@/design-system';

import { UserCard } from '../components/UserCard';

import type { BottomTabBarProps, BottomTabNavigationOptions } from 'expo-router/js-tabs';

export type TabIcons = Readonly<Record<string, IconName>>;

/**
 * Custom tab bar for the role tab navigators: design-system bottom TabBar on phones, the 216-wide
 * Sidebar on tablets. Labels come from each screen's `title`, badges from `tabBarBadge`.
 */
export function RoleTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  icons,
}: BottomTabBarProps & { icons: TabIcons }) {
  const { isTablet } = useDeviceLayout();
  const { t } = useTranslation();
  const user = useSessionUser();

  const items: NavItem[] = state.routes
    .filter((route) => descriptors[route.key]?.options.tabBarItemStyle !== HIDDEN)
    .map((route) => {
      const options = descriptors[route.key]?.options;
      const active = state.routes[state.index]?.key === route.key;
      const badge = options?.tabBarBadge;
      return {
        key: route.key,
        label: options?.title ?? route.name,
        icon: icons[route.name] ?? 'grid',
        badge: typeof badge === 'number' && badge > 0 ? badge : undefined,
        active,
        testID: `tab-${route.name}`,
        onPress: () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!active && !event.defaultPrevented) navigateToTab(route.key);
        },
      };
    });

  if (isTablet) {
    return (
      <Sidebar
        title={t('appName')}
        subtitle={user ? t(`roles.${user.role}`) : ''}
        items={items}
        footer={<UserCard />}
      />
    );
  }
  return <TabBar items={items} />;
}

/** Marker for tab routes that exist (deep-linkable) but have no tab button. */
const HIDDEN = { display: 'none' } as const;

/** Spread into a route's `options` to keep it out of the tab bar / sidebar. */
export const hiddenTab: BottomTabNavigationOptions = { tabBarItemStyle: HIDDEN };

/** Screen options shared by every role tab navigator (sidebar on the left for tablets). */
export const useRoleTabsScreenOptions = (): BottomTabNavigationOptions => {
  const { isTablet } = useDeviceLayout();
  return { headerShown: false, tabBarPosition: isTablet ? 'left' : 'bottom' };
};
