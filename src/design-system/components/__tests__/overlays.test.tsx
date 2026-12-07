import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { BottomSheet } from '../BottomSheet';
import { DialogHost } from '../Dialog';
import { EmptyState } from '../EmptyState';
import { ErrorView } from '../ErrorView';
import { dialog, toast, useOverlayStore } from '../overlays';
import { Text } from '../Text';
import { ToastHost } from '../Toast';

afterEach(() => {
  useOverlayStore.setState({ toast: null, dialog: null, sheet: null });
});

describe('toast', () => {
  it('shows, runs its action and hides', async () => {
    const onUndo = jest.fn();
    await render(<ToastHost />);
    await act(() =>
      toast.show({
        title: 'Đã xóa Bàn B07',
        message: 'Có thể hoàn tác',
        action: { label: 'Hoàn tác', onPress: onUndo },
      }),
    );
    expect(screen.getByText('Đã xóa Bàn B07')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('toast-action'));
    expect(onUndo).toHaveBeenCalled();
    expect(screen.queryByTestId('toast')).toBeNull();
  });

  it('auto-dismisses', async () => {
    jest.useFakeTimers();
    await render(<ToastHost />);
    await act(() => toast.success('Đã lưu'));
    expect(screen.getByText('Đã lưu')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(4000));
    expect(screen.queryByText('Đã lưu')).toBeNull();
    jest.useRealTimers();
  });
});

describe('dialog', () => {
  it('resolves with the user choice', async () => {
    await render(<DialogHost />);
    let answer: Promise<boolean> = Promise.resolve(false);
    await act(() => {
      answer = dialog.confirm({
        title: 'Đăng xuất?',
        confirmLabel: 'Đăng xuất',
        cancelLabel: 'Hủy',
      });
    });
    await fireEvent.press(screen.getByTestId('dialog-confirm'));
    await expect(answer).resolves.toBe(true);
  });
});

describe('BottomSheet', () => {
  it('closes on overlay tap', async () => {
    const onClose = jest.fn();
    await render(
      <BottomSheet visible onClose={onClose} title="Giỏ order" testID="sheet">
        <Text>Body</Text>
      </BottomSheet>,
    );
    expect(screen.getByText('Giỏ order')).toBeOnTheScreen();
    // The sheet is accessibility-modal, so the overlay is hidden from assistive tech by design.
    await fireEvent.press(screen.getByTestId('sheet-overlay', { includeHiddenElements: true }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('EmptyState / ErrorView', () => {
  it('runs actions', async () => {
    const onRetry = jest.fn();
    const onAction = jest.fn();
    await render(
      <>
        <ErrorView title="Lỗi" message="Mất mạng" retryLabel="Thử lại" onRetry={onRetry} />
        <EmptyState title="Trống" actionLabel="Thêm" onAction={onAction} />
      </>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Thêm' }));
    expect(onRetry).toHaveBeenCalled();
    expect(onAction).toHaveBeenCalled();
  });
});
