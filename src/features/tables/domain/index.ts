export {
  canDeleteTable,
  canRequestBill,
  countByStatus,
  groupByZone,
  TABLE_NAME_MAX,
  TABLE_SEATS_MAX,
  TABLE_SEATS_MIN,
  TABLE_STATUSES,
  ZONES,
  zonesInUse,
  type Table,
  type TableInput,
  type TableStatus,
  type Zone,
} from './table';
export type { TablesRepository } from './tables-repository';
export { createTablesUseCases, type TablesUseCases } from './use-cases';
