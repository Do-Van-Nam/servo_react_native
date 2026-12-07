import { QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react-native';

import type { Container } from '@/composition/container';
import { DIProvider } from '@/composition/context';
import { I18nextProvider, i18n } from '@/core/i18n';
import { DialogHost, SheetHost, ToastHost } from '@/design-system';

import { createTestContainer } from './infrastructure';

import type { ReactElement, ReactNode } from 'react';

export interface ProviderOptions {
  container?: Container;
}

export const createWrapper = (container: Container) =>
  function TestProviders({ children }: { children: ReactNode }) {
    return (
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={container.infra.queryClient}>
          <DIProvider container={container}>
            {children}
            <ToastHost />
            <DialogHost />
            <SheetHost />
          </DIProvider>
        </QueryClientProvider>
      </I18nextProvider>
    );
  };

/** Renders with every app provider (i18n, query client, DI, overlay hosts). */
export const renderWithProviders = async (
  ui: ReactElement,
  { container = createTestContainer(), ...options }: ProviderOptions & RenderOptions = {},
) => {
  const result = await render(ui, { wrapper: createWrapper(container), ...options });
  return { ...result, container };
};
