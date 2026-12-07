import type { Infrastructure } from './infrastructure';

/**
 * Composition root: wires data sources → repositories → use cases for every feature.
 * Each feature exposes `createXModule(infra)` from `src/features/x/di.ts`.
 * Presentation reads the result through `useUseCases()` (React context), never imports data.
 */
export const createContainer = (infra: Infrastructure) => ({
  infra,
});

export type Container = ReturnType<typeof createContainer>;
