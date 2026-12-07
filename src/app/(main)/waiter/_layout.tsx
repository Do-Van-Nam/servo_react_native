import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { RoleTabBar, useRoleTabsScreenOptions, type TabIcons } from '@/shared';

const ICONS: TabIcons = { tables: 'grid', order: 'plus', orders: 'clock', bill: 'receipt' };

export default function WaiterTabsLayout() {
  const { t } = useTranslation();
  const screenOptions = useRoleTabsScreenOptions();
  return (
    <Tabs screenOptions={screenOptions} tabBar={(props) => <RoleTabBar {...props} icons={ICONS} />}>
      <Tabs.Screen name="tables" options={{ title: t('tabs.tables') }} />
      <Tabs.Screen name="order" options={{ title: t('tabs.order') }} />
      <Tabs.Screen name="orders" options={{ title: t('tabs.tickets') }} />
      <Tabs.Screen name="bill" options={{ title: t('tabs.bill') }} />
    </Tabs>
  );
}
