import { act, renderHook } from '@testing-library/react-native';

import { appError, err, ok } from '@/core/types';
import { useOverlayStore } from '@/design-system';
import { createTestContainer, createWrapper } from '@/test';

import { useUndoableDelete } from '../use-undoable-delete';

const setup = async (commit: jest.Mock) => {
  const container = createTestContainer();
  const invalidate = jest.spyOn(container.infra.queryClient, 'invalidateQueries');
  const rendered = await renderHook(
    () => useUndoableDelete({ commit, invalidate: [['staff']], undoWindowMs: 1000 }),
    { wrapper: createWrapper(container) },
  );
  return { invalidate, ...rendered };
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('useUndoableDelete', () => {
  it('hides the item, then deletes and refreshes when the window ends', async () => {
    const commit = jest.fn(async (_id: string) => ok(undefined));
    const { result, invalidate } = await setup(commit);

    await act(async () => result.current.remove('s1', 'Linh'));
    expect(result.current.pendingIds.has('s1')).toBe(true);
    expect(useOverlayStore.getState().toast?.action).toBeDefined();
    expect(commit).not.toHaveBeenCalled();

    await act(async () => jest.advanceTimersByTime(1000));
    expect(commit).toHaveBeenCalledWith('s1');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['staff'] });
    expect(result.current.pendingIds.has('s1')).toBe(false);
  });

  it('restores the item on undo and never deletes it', async () => {
    const commit = jest.fn(async (_id: string) => ok(undefined));
    const { result } = await setup(commit);

    await act(async () => result.current.remove('s1', 'Linh'));
    await act(async () => useOverlayStore.getState().toast?.action?.onPress());
    await act(async () => jest.advanceTimersByTime(2000));

    expect(commit).not.toHaveBeenCalled();
    expect(result.current.pendingIds.size).toBe(0);
  });

  it('brings the item back and reports when the delete fails', async () => {
    const commit = jest.fn(async (_id: string) => err(appError('conflict', 'in use')));
    const { result } = await setup(commit);

    await act(async () => result.current.remove('t1', 'B01'));
    await act(async () => jest.advanceTimersByTime(1000));

    expect(result.current.pendingIds.has('t1')).toBe(false);
    expect(useOverlayStore.getState().toast?.tone).toBe('error');
  });

  it('commits pending deletes when the screen goes away', async () => {
    const commit = jest.fn(async (_id: string) => ok(undefined));
    const { result, unmount } = await setup(commit);

    await act(async () => result.current.remove('s1', 'Linh'));
    await act(async () => unmount());
    expect(commit).toHaveBeenCalledWith('s1');
  });
});
