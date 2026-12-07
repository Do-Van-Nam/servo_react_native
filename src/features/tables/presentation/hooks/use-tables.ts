import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUseCases } from '@/composition';
import { unwrap } from '@/core/query';
import { useUndoableDelete } from '@/shared';

import { tableKeys } from '../query-keys';

import type { Table, TableInput } from '../../domain';

/** All tables of the restaurant (floor map, admin list, bill picker, order screen). */
export const useTables = () => {
  const { tables } = useUseCases();
  return useQuery({ queryKey: tableKeys.list(), queryFn: () => unwrap(tables.list()) });
};

/** One table from the shared list (undefined while loading or when it no longer exists). */
export const useTable = (id: string | undefined) => {
  const query = useTables();
  const table = id ? query.data?.find((t) => t.id === id) : undefined;
  return { ...query, table };
};

const replaceInList = (list: Table[] | undefined, table: Table) =>
  list?.map((t) => (t.id === table.id ? table : t));

export const useSaveTable = () => {
  const { tables } = useUseCases();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string | undefined; input: TableInput }) =>
      unwrap(tables.save(id, input)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tableKeys.all() }),
  });
};

export const useRequestBill = () => {
  const { tables } = useUseCases();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (table: Table) => unwrap(tables.requestBill(table)),
    onSuccess: (table) =>
      queryClient.setQueryData<Table[]>(tableKeys.list(), (list) => replaceInList(list, table)),
  });
};

/** Manager delete with the 10 s undo window (the list hides `pendingIds`). */
export const useDeleteTable = () => {
  const { tables } = useUseCases();
  return useUndoableDelete({ commit: (id) => tables.remove(id), invalidate: [tableKeys.all()] });
};
