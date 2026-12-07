import { useTranslation } from 'react-i18next';

import type { Table } from '../../domain';

/** Shared copy for a table: status, "3 chỗ · sẵn sàng" / "2 đơn · 4 chỗ", accessibility label. */
export const useTableLabels = () => {
  const { t } = useTranslation('tables');
  const { t: tc } = useTranslation();
  return {
    status: (table: Table) => t(`status.${table.status}`),
    zone: (table: Table) => tc(`zones.${table.zone}`),
    meta: (table: Table) =>
      table.status === 'free'
        ? t('metaFree', { count: table.seats })
        : t('metaBusy', { orders: table.openOrders, seats: table.seats }),
    seatLine: (table: Table) =>
      t('seatLine', { zone: tc(`zones.${table.zone}`), count: table.seats }),
    capacity: (table: Table) => t('capacity', { count: table.seats }),
    a11y: (table: Table) =>
      `${tc('tableName', { name: table.name })}, ${t(`status.${table.status}`)}, ${
        table.status === 'free'
          ? t('metaFree', { count: table.seats })
          : t('metaBusy', { orders: table.openOrders, seats: table.seats })
      }`,
  };
};
