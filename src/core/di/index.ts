/*
 * Only the React side of DI is exported here so feature presentation code can import it without
 * pulling in every feature module (no require cycles). The root layout imports
 * `createContainer` / `createInfrastructure` from their own files.
 */
export { DIProvider, useInfra, useUseCases } from './context';
export type { Container } from './container';
export type { Infrastructure } from './infrastructure';
