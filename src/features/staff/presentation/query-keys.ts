import { QUERY_ROOTS } from '@/core/query';

export const staffKeys = {
  all: [QUERY_ROOTS.staff] as const,
  list: () => [QUERY_ROOTS.staff, 'list'] as const,
  detail: (id: string) => [QUERY_ROOTS.staff, 'detail', id] as const,
};
