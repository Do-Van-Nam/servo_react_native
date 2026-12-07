import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../Button';

describe('Button', () => {
  it('renders the label and handles presses', async () => {
    const onPress = jest.fn();
    await render(<Button label="Gửi bếp" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Gửi bếp' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire when disabled and exposes the state', async () => {
    const onPress = jest.fn();
    await render(<Button label="Xác nhận" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Xác nhận' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows a busy spinner instead of the label while loading', async () => {
    await render(<Button label="Lưu" loading />);
    const button = screen.getByRole('button', { name: 'Lưu' });
    expect(button).toBeBusy();
    expect(screen.queryByText('Lưu')).toBeNull();
  });
});
