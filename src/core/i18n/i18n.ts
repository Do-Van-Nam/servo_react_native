import { getLocales } from 'expo-localization';
import { createInstance, type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE, isLanguage, type Language } from '../types/language';
import { en } from './locales/en';
import { vi } from './locales/vi';

export const NAMESPACES = Object.keys(vi) as (keyof typeof vi)[];
export const resources = { vi, en } as const;

/** Device language if supported, otherwise Vietnamese. */
export const detectDeviceLanguage = (): Language => {
  const code = getLocales()[0]?.languageCode;
  return isLanguage(code) ? code : DEFAULT_LANGUAGE;
};

/** Creates and synchronously initializes an i18next instance (resources are bundled). */
export const createI18n = (lng: Language): I18n => {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    lng,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: ['vi', 'en'],
    ns: NAMESPACES,
    defaultNS: 'common',
    resources,
    initAsync: false,
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  return instance;
};
