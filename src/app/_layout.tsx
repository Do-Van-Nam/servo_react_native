import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useUnistyles } from 'react-native-unistyles';

import { AppProviders, createContainer, useInfra } from '@/composition';
import { analytics, useScreenTracking } from '@/core/analytics';
import { useSessionStatus, useSessionUser } from '@/core/auth';
import { createInfrastructure } from '@/core/di';
import { errorReporter } from '@/core/error';
import { canAccess, pendingRedirect, useNavigationReady } from '@/core/navigation';
import { useNotificationLifecycle } from '@/core/notifications';

void SplashScreen.preventAutoHideAsync();

export { RouteErrorBoundary as ErrorBoundary } from '@/core/error';

export default function RootLayout() {
  // Built once per app process; tests build their own through src/test.
  const [container] = useState(() => createContainer(createInfrastructure()));

  useEffect(() => {
    void container.infra.session
      .restore()
      .then((user) => {
        // A cold-start deep link the restored role may open is already being routed to; forget it.
        // One it may not open is left for `/` to explain (the role guard redirects there).
        const pending = pendingRedirect.peek();
        if (user && pending && canAccess(pending, user.role)) pendingRedirect.clear();
      })
      .finally(() => void SplashScreen.hideAsync());
  }, [container]);

  return (
    <AppProviders container={container}>
      <RootNavigator />
    </AppProviders>
  );
}

function RootNavigator() {
  const { theme } = useUnistyles();
  const status = useSessionStatus();
  const user = useSessionUser();
  useScreenTracking(analytics);
  useNavigationReady();
  useNotificationLifecycle(useInfra().notifications);

  useEffect(() => {
    errorReporter.setUser(user);
    analytics.identify(user?.id ?? null, user ? { role: user.role } : undefined);
  }, [user]);

  const signedIn = status === 'signedIn';
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.bg.app },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={!signedIn} redirectTo="/">
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn} redirectTo="/login">
        <Stack.Screen name="(main)" />
      </Stack.Protected>
      <Stack.Screen name="_dev/design-system" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}
