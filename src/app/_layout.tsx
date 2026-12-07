import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useUnistyles } from 'react-native-unistyles';

import { analytics, useScreenTracking } from '@/core/analytics';
import { useSessionStatus, useSessionUser } from '@/core/auth';
import { createContainer } from '@/core/di/container';
import { createInfrastructure } from '@/core/di/infrastructure';
import { errorReporter } from '@/core/error';
import { AppProviders } from '@/shared';

void SplashScreen.preventAutoHideAsync();

export { RouteErrorBoundary as ErrorBoundary } from '@/core/error';

export default function RootLayout() {
  // Built once per app process; tests build their own through src/test.
  const [container] = useState(() => createContainer(createInfrastructure()));

  useEffect(() => {
    void container.infra.session.restore().finally(() => void SplashScreen.hideAsync());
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

  useEffect(() => {
    errorReporter.setUser(user);
    analytics.identify(user?.id ?? null, user ? { role: user.role } : undefined);
  }, [user]);

  // Keep the splash up until the stored session has been read.
  if (status === 'restoring') return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.bg.app },
      }}
    />
  );
}
