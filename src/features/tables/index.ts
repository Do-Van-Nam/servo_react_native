/** Public API of the tables feature (routes and other features import only this file). */
export {
  canRequestBill,
  countByStatus,
  TABLE_STATUSES,
  ZONES,
  type Table,
  type TableStatus,
  type Zone,
} from './domain';
export {
  FloorMapScreen,
  tableKeys,
  TableFormScreen,
  TablesAdminScreen,
  tableStatusTone,
  useTable,
  useTables,
} from './presentation';
export type { TablesModule } from './di';
