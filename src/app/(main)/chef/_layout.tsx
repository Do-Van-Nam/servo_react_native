import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { RoleTabBar, useRoleTabsScreenOptions, type TabIcons } from '@/shared';

const ICONS: TabIcons = { queue: 'flame', ready: 'check' };

export default function ChefTabsLayout() {
  const { t } = useTranslation();
  const screenOptions = useRoleTabsScreenOptions();
  return (
    <Tabs screenOptions={screenOptions} tabBar={(props) => <RoleTabBar {...props} icons={ICONS} />}>
      <Tabs.Screen name="queue" options={{ title: t('tabs.queue') }} />
      <Tabs.Screen name="ready" options={{ title: t('tabs.ready') }} />
    </Tabs>
  );
}
