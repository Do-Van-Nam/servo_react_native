import { useSyncExternalStore } from 'react';

import { appStorage, STORAGE_KEYS } from '../storage';
import { createI18n, detectDeviceLanguage } from './i18n';
import { isLanguage, type Language } from '../types/language';

const stored = appStorage.getString(STORAGE_KEYS.language);
const initial: Language = isLanguage(stored) ? stored : detectDeviceLanguage();

/** The app's i18next instance. Provided via I18nextProvider in the root layout. */
export const i18n = createI18n(initial);

const listeners = new Set<() => void>();

export const getLanguage = (): Language => (isLanguage(i18n.language) ? i18n.language : initial);

/** Switches language at runtime and persists the choice. */
export const setLanguage = async (lng: Language): Promise<void> => {
  appStorage.setString(STORAGE_KEYS.language, lng);
  await i18n.changeLanguage(lng);
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Current language as reactive state (for money formatting, localized entity names). */
export const useLanguage = (): Language =>
  useSyncExternalStore(subscribe, getLanguage, getLanguage);
