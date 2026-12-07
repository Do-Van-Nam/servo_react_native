import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useMemo } from 'react';

import { useUseCases } from '@/composition';
import { useSessionUser } from '@/core/auth';
import { unwrap } from '@/core/query';
import { useUndoableDelete } from '@/shared';

import { staffKeys } from '../query-keys';

import type { Staff, StaffDraft, StaffPage } from '../../domain';

/** Paginated staff list (infinite scroll). */
export const useStaffList = () => {
  const staff = useUseCases().staff;
  const query = useInfiniteQuery({
    queryKey: staffKeys.list(),
    queryFn: ({ pageParam }) => unwrap(staff.list(pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last: StaffPage) => (last.hasMore ? last.page + 1 : undefined),
  });
  const items = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  const total = query.data?.pages[0]?.total ?? 0;
  return { ...query, items, total };
};

/** One staff member for the edit form; seeded from the list cache when it is there. */
export const useStaffMember = (id: string | undefined) => {
  const staff = useUseCases().staff;
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: staffKeys.detail(id ?? ''),
    queryFn: () => unwrap(staff.get(id ?? '')),
    enabled: Boolean(id),
    initialData: () =>
      queryClient
        .getQueryData<InfiniteData<StaffPage>>(staffKeys.list())
        ?.pages.flatMap((p) => p.items)
        .find((s) => s.id === id),
  });
};

export const useSaveStaff = (id: string | undefined) => {
  const staff = useUseCases().staff;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: StaffDraft) => unwrap(staff.save(id, draft)),
    onSuccess: async (saved: Staff) => {
      queryClient.setQueryData(staffKeys.detail(saved.id), saved);
      await queryClient.invalidateQueries({ queryKey: staffKeys.list() });
    },
  });
};

/** Delete with the 10 s undo window; never offered for the signed-in manager. */
export const useDeleteStaff = () => {
  const staff = useUseCases().staff;
  const userId = useSessionUser()?.id;
  return useUndoableDelete({
    commit: (id) => staff.remove(id, userId),
    invalidate: [staffKeys.all],
  });
};
