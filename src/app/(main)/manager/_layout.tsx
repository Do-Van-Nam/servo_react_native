import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { RoleTabBar, useRoleTabsScreenOptions, type TabIcons } from '@/shared';

const ICONS: TabIcons = { dashboard: 'chart', staff: 'users', menu: 'plate', tables: 'grid' };

export default function ManagerTabsLayout() {
  const { t } = useTranslation();
  const screenOptions = useRoleTabsScreenOptions();
  return (
    <Tabs screenOptions={screenOptions} tabBar={(props) => <RoleTabBar {...props} icons={ICONS} />}>
      <Tabs.Screen name="dashboard" options={{ title: t('tabs.overview') }} />
      <Tabs.Screen name="staff" options={{ title: t('tabs.staff') }} />
      <Tabs.Screen name="menu" options={{ title: t('tabs.menu') }} />
      <Tabs.Screen name="tables" options={{ title: t('tabs.tables') }} />
    </Tabs>
  );
}
