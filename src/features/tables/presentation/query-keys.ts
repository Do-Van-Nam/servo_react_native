import { QUERY_ROOTS } from '@/core/query';

export const tableKeys = {
  all: () => [QUERY_ROOTS.tables] as const,
  list: () => [QUERY_ROOTS.tables, 'list'] as const,
};
