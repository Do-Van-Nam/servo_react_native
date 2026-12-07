import { createContext, useContext, type ReactNode } from 'react';

import type { Container } from './container';

const DIContext = createContext<Container | null>(null);

export function DIProvider({ container, children }: { container: Container; children: ReactNode }) {
  return <DIContext.Provider value={container}>{children}</DIContext.Provider>;
}

/** Feature use cases + infrastructure from the composition root. */
export const useUseCases = (): Container => {
  const c = useContext(DIContext);
  if (!c) throw new Error('useUseCases must be used inside <DIProvider>');
  return c;
};

export const useInfra = () => useUseCases().infra;
