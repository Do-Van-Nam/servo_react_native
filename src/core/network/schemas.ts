import { z, type ZodType } from 'zod';

/** `{ items: T[] }` — non-paginated collections. */
export const listSchema = <T extends ZodType>(item: T) => z.object({ items: z.array(item) });

/** `{ items, page, limit, total }` — paginated collections. */
export const pageSchema = <T extends ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().min(0),
  });

/** `{ items, nextCursor }` — cursor-paginated collections (`nextCursor: null` on the last page). */
export const cursorPageSchema = <T extends ZodType>(item: T) =>
  z.object({ items: z.array(item), nextCursor: z.string().nullable() });
