import { useSyncExternalStore } from 'react';
import { UnistylesRuntime } from 'react-native-unistyles';

import { appStorage, STORAGE_KEYS } from '@/core/storage';

export const THEME_PREFERENCES = ['system', 'dark', 'light'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

/** The design is dark-first, so dark is the default until the user picks something else. */
export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'dark';

const isPreference = (v: unknown): v is ThemePreference =>
  typeof v === 'string' && (THEME_PREFERENCES as readonly string[]).includes(v);

export const readThemePreference = (): ThemePreference => {
  const v = appStorage.getString(STORAGE_KEYS.themePreference);
  return isPreference(v) ? v : DEFAULT_THEME_PREFERENCE;
};

let current = readThemePreference();
const listeners = new Set<() => void>();

/** Applies a preference to Unistyles at runtime and persists it in MMKV. */
export const setThemePreference = (pref: ThemePreference): void => {
  current = pref;
  appStorage.setString(STORAGE_KEYS.themePreference, pref);
  if (pref === 'system') {
    UnistylesRuntime.setAdaptiveThemes(true);
  } else {
    UnistylesRuntime.setAdaptiveThemes(false);
    UnistylesRuntime.setTheme(pref);
  }
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const snapshot = () => current;

export const useThemePreference = (): ThemePreference =>
  useSyncExternalStore(subscribe, snapshot, snapshot);
