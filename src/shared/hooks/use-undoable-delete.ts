import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CONSTANTS } from '@/core/config';
import { useErrorMessage } from '@/core/error';
import type { AppError, Result } from '@/core/types';
import { toast } from '@/design-system';

export interface UndoableDeleteOptions {
  /** Performs the real delete once the undo window has passed. */
  commit: (id: string) => Promise<Result<unknown, AppError>>;
  /** Queries to refresh after a committed delete (e.g. `[QUERY_ROOTS.staff]`). */
  invalidate: readonly QueryKey[];
  undoWindowMs?: number;
}

export interface UndoableDelete {
  /** Ids hidden from the list while their undo window runs. Filter them out when rendering. */
  pendingIds: ReadonlySet<string>;
  /** Hides the item, shows "Deleted {name}" with Undo, deletes on the server when the window ends. */
  remove: (id: string, name: string) => void;
}

/**
 * Delete with a 10 s undo (design G7): optimistic hide → toast with Undo → `commit` after the
 * window. Leaving the screen commits pending deletes right away rather than dropping them.
 */
export const useUndoableDelete = ({
  commit,
  invalidate,
  undoWindowMs = CONSTANTS.UNDO_WINDOW_MS,
}: UndoableDeleteOptions): UndoableDelete => {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const mounted = useRef(true);

  const unhide = useCallback((id: string) => {
    if (!mounted.current) return;
    setPendingIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const run = useCallback(
    async (id: string) => {
      timers.current.delete(id);
      const result = await commit(id);
      if (!result.ok) {
        toast.error(errorMessage(result.error));
        unhide(id);
        return;
      }
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      unhide(id);
    },
    [commit, errorMessage, invalidate, queryClient, unhide],
  );

  // Keep the latest `run` for the unmount flush without re-subscribing the effect.
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  }, [run]);

  useEffect(() => {
    mounted.current = true;
    const pending = timers.current;
    return () => {
      mounted.current = false;
      pending.forEach((timer, id) => {
        clearTimeout(timer);
        void runRef.current(id);
      });
      pending.clear();
    };
  }, []);

  const remove = useCallback(
    (id: string, name: string) => {
      setPendingIds((prev) => new Set(prev).add(id));
      timers.current.set(
        id,
        setTimeout(() => void run(id), undoWindowMs),
      );
      toast.show({
        title: t('deleted', { name }),
        message: t('undoHint'),
        durationMs: undoWindowMs,
        action: {
          label: t('undo'),
          onPress: () => {
            const timer = timers.current.get(id);
            if (timer) clearTimeout(timer);
            timers.current.delete(id);
            unhide(id);
            toast.hide();
          },
        },
      });
    },
    [run, t, undoWindowMs, unhide],
  );

  return { pendingIds, remove };
};
