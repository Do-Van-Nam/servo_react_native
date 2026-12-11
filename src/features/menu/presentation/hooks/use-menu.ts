import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useMemo } from 'react';

import { useUseCases } from '@/composition';
import { useErrorMessage } from '@/core/error';
import { unwrap } from '@/core/query';
import { toast } from '@/design-system';

import {
  hasNextPage,
  withStock,
  type Dish,
  type DishDraft,
  type DishFilter,
  type Page,
} from '../../domain';
import { menuKeys } from '../query-keys';

/** Categories change rarely: keep them fresh for 5 minutes. */
const CATEGORIES_STALE_MS = 5 * 60_000;

export const useCategories = () => {
  const menu = useUseCases().menu;
  return useQuery({
    queryKey: menuKeys.categories(),
    queryFn: () => unwrap(menu.getCategories()),
    staleTime: CATEGORIES_STALE_MS,
  });
};

/**
 * Paginated dishes (infinite scroll). `dishes` is the flattened list of loaded pages.
 * Pass `enabled: false` until the filter is known (e.g. no category selected yet).
 */
export const useDishes = (filter: DishFilter, { enabled = true }: { enabled?: boolean } = {}) => {
  const menu = useUseCases().menu;
  const query = useInfiniteQuery({
    queryKey: menuKeys.dishes(filter),
    queryFn: ({ pageParam }) => unwrap(menu.getDishes(filter, pageParam)),
    initialPageParam: null as string | null,
    getNextPageParam: (last: Page<Dish>) => (hasNextPage(last) ? last.nextCursor : undefined),
    enabled,
  });
  const dishes = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  return { ...query, dishes };
};

export const useDish = (id: string | undefined) => {
  const menu = useUseCases().menu;
  return useQuery({
    queryKey: menuKeys.dish(id ?? ''),
    queryFn: () => unwrap(menu.getDish(id ?? '')),
    enabled: id !== undefined,
  });
};

export const useMenuStats = () => {
  const menu = useUseCases().menu;
  return useQuery({ queryKey: menuKeys.stats(), queryFn: () => unwrap(menu.getStats()) });
};

type DishPages = InfiniteData<Page<Dish>, string | null>;

const patchDish = (data: DishPages | undefined, id: string, fn: (d: Dish) => Dish) =>
  data && {
    ...data,
    pages: data.pages.map((p) => ({
      ...p,
      items: p.items.map((d) => (d.id === id ? fn(d) : d)),
    })),
  };

/** Optimistic "Còn hàng / Hết hàng" toggle; rolls back with an error toast on failure. */
export const useSetDishStock = () => {
  const menu = useUseCases().menu;
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();

  return useMutation({
    mutationFn: ({ id, inStock }: { id: string; inStock: boolean }) =>
      unwrap(menu.setStock(id, inStock)),
    onMutate: async ({ id, inStock }) => {
      await queryClient.cancelQueries({ queryKey: menuKeys.dishLists() });
      const previous = queryClient.getQueriesData<DishPages>({ queryKey: menuKeys.dishLists() });
      queryClient.setQueriesData<DishPages>({ queryKey: menuKeys.dishLists() }, (data) =>
        patchDish(data, id, (d) => withStock(d, inStock)),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(errorMessage(error));
    },
    onSuccess: (saved) => {
      queryClient.setQueriesData<DishPages>({ queryKey: menuKeys.dishLists() }, (data) =>
        patchDish(data, saved.id, () => saved),
      );
      queryClient.setQueryData(menuKeys.dish(saved.id), saved);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: menuKeys.stats() }),
  });
};

export const useSaveDish = (id: string | undefined) => {
  const menu = useUseCases().menu;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: DishDraft) => unwrap(menu.saveDish(id, draft)),
    onSuccess: (saved) => {
      queryClient.setQueryData(menuKeys.dish(saved.id), saved);
      return queryClient.invalidateQueries({ queryKey: menuKeys.all() });
    },
  });
};
