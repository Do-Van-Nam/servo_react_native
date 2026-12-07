import { useTranslation } from 'react-i18next';

import type { AppError } from '../types/app-error';

/** User-facing text for an AppError (errors namespace, keyed by kind). */
export const useErrorMessage = () => {
  const { t } = useTranslation('errors');
  return (error: AppError | null | undefined): string => (error ? t(error.kind) : t('unknown'));
};
