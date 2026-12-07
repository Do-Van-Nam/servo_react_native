import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { usePendingOrderCount, useReadyOrderCount } from '@/features/orders';
import { RoleTabBar, useRoleTabsScreenOptions, type TabIcons } from '@/shared';

const ICONS: TabIcons = { queue: 'flame', ready: 'check' };

export default function ChefTabsLayout() {
  const { t } = useTranslation();
  const screenOptions = useRoleTabsScreenOptions();
  const pending = usePendingOrderCount();
  const ready = useReadyOrderCount();
  return (
    <Tabs screenOptions={screenOptions} tabBar={(props) => <RoleTabBar {...props} icons={ICONS} />}>
      <Tabs.Screen
        name="queue"
        options={{ title: t('tabs.queue'), tabBarBadge: pending > 0 ? pending : undefined }}
      />
      <Tabs.Screen
        name="ready"
        options={{ title: t('tabs.ready'), tabBarBadge: ready > 0 ? ready : undefined }}
      />
    </Tabs>
  );
}
