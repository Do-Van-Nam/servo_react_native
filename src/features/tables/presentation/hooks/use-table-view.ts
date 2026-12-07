import { useCallback, useState } from 'react';

import { useInfra } from '@/composition';
import { STORAGE_KEYS } from '@/core/storage';

export type TableView = 'map' | 'list';

const isTableView = (v: unknown): v is TableView => v === 'map' || v === 'list';

/** Floor map vs list, remembered across launches (MMKV, survives sign-out). */
export const useTableView = (): [TableView, (view: TableView) => void] => {
  const { storage } = useInfra();
  const [view, setViewState] = useState<TableView>(() => {
    const stored = storage.getString(STORAGE_KEYS.tableView);
    return isTableView(stored) ? stored : 'map';
  });
  const setView = useCallback(
    (next: TableView) => {
      storage.setString(STORAGE_KEYS.tableView, next);
      setViewState(next);
    },
    [storage],
  );
  return [view, setView];
};
