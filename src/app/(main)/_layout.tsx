import { Stack } from 'expo-router';
import { useUnistyles } from 'react-native-unistyles';

import { useSessionUser } from '@/core/auth';

/**
 * Signed-in area. Each role's tab navigator is only registered for that role, so a waiter can
 * never land on /manager/* (they are sent to `/`, which routes to their home).
 */
export default function MainLayout() {
  const { theme } = useUnistyles();
  const role = useSessionUser()?.role;
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.bg.app } }}
    >
      <Stack.Protected guard={role === 'waiter'} redirectTo="/">
        <Stack.Screen name="waiter" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'chef'} redirectTo="/">
        <Stack.Screen name="chef" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'manager'} redirectTo="/">
        <Stack.Screen name="manager" />
      </Stack.Protected>
      <Stack.Screen
        name="account"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: true,
          sheetCornerRadius: theme.radius.sheet,
          contentStyle: { backgroundColor: theme.colors.surface[1] },
        }}
      />
      <Stack.Screen name="notifications/permission" options={{ presentation: 'modal' }} />
      <Stack.Screen name="notifications/settings" />
    </Stack>
  );
}
