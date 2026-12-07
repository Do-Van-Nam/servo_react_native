import { fireEvent, render, screen } from '@testing-library/react-native';

import { Chip } from '../Chip';
import { ChoiceField } from '../ChoiceField';
import { PinDots, PinPad } from '../PinPad';
import { SegmentedControl } from '../SegmentedControl';
import { TextField } from '../TextField';

describe('SegmentedControl', () => {
  it('marks the active option and reports changes', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl
        value="map"
        onChange={onChange}
        options={[
          { value: 'map', label: 'Sơ đồ bàn' },
          { value: 'list', label: 'Danh sách', count: 3 },
        ]}
      />,
    );
    expect(screen.getByRole('tab', { name: 'Sơ đồ bàn' })).toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Danh sách · 3' }));
    expect(onChange).toHaveBeenCalledWith('list');
  });
});

describe('Chip / ChoiceField', () => {
  it('exposes selection to accessibility', async () => {
    await render(<Chip label="Món chính" selected />);
    expect(screen.getByRole('button', { name: 'Món chính' })).toBeSelected();
  });

  it('selects a choice', async () => {
    const onChange = jest.fn();
    await render(
      <ChoiceField
        label="Khu vực"
        value="indoor"
        onChange={onChange}
        options={[
          { value: 'indoor', label: 'Trong nhà' },
          { value: 'vip', label: 'Phòng VIP' },
        ]}
      />,
    );
    await fireEvent.press(screen.getByText('Phòng VIP'));
    expect(onChange).toHaveBeenCalledWith('vip');
  });
});

describe('TextField', () => {
  it('shows the error message and forwards text', async () => {
    const onChangeText = jest.fn();
    await render(
      <TextField label="Giá" error="Giá phải là số lớn hơn 0" onChangeText={onChangeText} />,
    );
    expect(screen.getByText('Giá phải là số lớn hơn 0')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Giá'), '185000');
    expect(onChangeText).toHaveBeenCalledWith('185000');
  });
});

describe('PinPad', () => {
  it('emits digits and delete', async () => {
    const onDigit = jest.fn();
    const onDelete = jest.fn();
    await render(<PinPad onDigit={onDigit} onDelete={onDelete} deleteLabel="Xóa số" />);
    await fireEvent.press(screen.getByRole('keyboardkey', { name: '7' }));
    await fireEvent.press(screen.getByRole('keyboardkey', { name: 'Xóa số' }));
    expect(onDigit).toHaveBeenCalledWith('7');
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('announces progress', async () => {
    await render(<PinDots length={4} filled={2} accessibilityLabel="2/4" />);
    expect(screen.getByLabelText('2/4')).toBeOnTheScreen();
  });
});
