import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { useReadyOrderCount } from '@/features/orders';
import { RoleTabBar, useRoleTabsScreenOptions, type TabIcons } from '@/shared';

const ICONS: TabIcons = { tables: 'grid', order: 'plus', orders: 'clock', bill: 'receipt' };

export default function WaiterTabsLayout() {
  const { t } = useTranslation();
  const screenOptions = useRoleTabsScreenOptions();
  const ready = useReadyOrderCount();
  return (
    <Tabs screenOptions={screenOptions} tabBar={(props) => <RoleTabBar {...props} icons={ICONS} />}>
      <Tabs.Screen name="tables" options={{ title: t('tabs.tables') }} />
      <Tabs.Screen name="order" options={{ title: t('tabs.order') }} />
      <Tabs.Screen
        name="orders"
        options={{ title: t('tabs.tickets'), tabBarBadge: ready > 0 ? ready : undefined }}
      />
      <Tabs.Screen name="bill" options={{ title: t('tabs.bill') }} />
    </Tabs>
  );
}
