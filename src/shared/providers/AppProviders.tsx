import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { CONSTANTS } from '@/core/config';
import type { Container } from '@/core/di';
import { DIProvider } from '@/core/di';
import { ErrorBoundary } from '@/core/error';
import { I18nextProvider, i18n } from '@/core/i18n';
import { bindQueryManagers, createQueryPersister, shouldPersistQuery } from '@/core/query';
import { DialogHost, SheetHost, ToastHost } from '@/design-system';

import { ForceUpdateGate } from '../components/ForceUpdateGate';
import { OfflineBanner } from '../components/OfflineBanner';

/**
 * Every app-wide provider in one place (gesture root, i18n, query cache with MMKV persistence,
 * DI container, global error boundary, OTA gate, overlay hosts).
 */
export function AppProviders({
  container,
  children,
}: {
  container: Container;
  children: ReactNode;
}) {
  const { theme } = useUnistyles();
  const { queryClient, storage } = container.infra;
  const [persister] = useState(() => createQueryPersister(storage));
  useEffect(() => bindQueryManagers(), []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <I18nextProvider i18n={i18n}>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister,
            maxAge: CONSTANTS.QUERY_CACHE_MAX_AGE_MS,
            buster: Constants.expoConfig?.version ?? '0',
            dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
          }}
        >
          <DIProvider container={container}>
            <StatusBar style={theme.colors.statusBar} />
            <ErrorBoundary scope="root">
              <ForceUpdateGate>{children}</ForceUpdateGate>
            </ErrorBoundary>
            <OfflineBanner />
            <ToastHost />
            <DialogHost />
            <SheetHost />
          </DIProvider>
        </PersistQueryClientProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
}));
