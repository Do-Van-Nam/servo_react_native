import './types';

export { createI18n, detectDeviceLanguage, NAMESPACES, resources } from './i18n';
export { getLanguage, i18n, setLanguage, useLanguage } from './language-store';
export type { Translations } from './locales/en';
export { useTranslation, Trans, I18nextProvider } from 'react-i18next';
