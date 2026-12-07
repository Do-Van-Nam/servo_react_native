import NetInfo from '@react-native-community/netinfo';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { focusManager, onlineManager, QueryClient, type Query } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

import { CONSTANTS } from '../config/constants';
import { STORAGE_KEYS } from '../storage/keys';
import { isAppError, isRetryable } from '../types/app-error';

import type { KeyValueStorage } from '../storage/key-value-storage';

export const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: CONSTANTS.QUERY_CACHE_MAX_AGE_MS,
        // The HTTP client already retries transient failures; one extra retry at query level
        // only for retryable kinds (never for 4xx).
        retry: (count, error) => count < 1 && isAppError(error) && isRetryable(error),
        refetchOnWindowFocus: true,
        networkMode: 'online',
      },
      mutations: { retry: false, networkMode: 'online' },
    },
  });

/** Wires React Query to device connectivity and app foreground state. Returns an unsubscribe. */
export const bindQueryManagers = (): (() => void) => {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((s) =>
      setOnline(Boolean(s.isConnected) && s.isInternetReachable !== false),
    ),
  );
  const sub = AppState.addEventListener('change', (status) => {
    if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
  });
  return () => sub.remove();
};

/** MMKV-backed persister for the query cache (offline start with last known data). */
export const createQueryPersister = (storage: KeyValueStorage) =>
  createSyncStoragePersister({
    key: STORAGE_KEYS.queryCache,
    storage: {
      getItem: (k) => storage.getString(k) ?? null,
      setItem: (k, v) => storage.setString(k, v),
      removeItem: (k) => storage.remove(k),
    },
    throttleTime: 1000,
  });

/** Only successful queries that did not opt out (`meta: { persist: false }`) are persisted. */
export const shouldPersistQuery = (query: Query): boolean =>
  query.state.status === 'success' && query.meta?.persist !== false;
