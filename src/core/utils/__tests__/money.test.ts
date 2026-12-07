import { formatMoney, parseMoneyInput } from '../money';

describe('formatMoney', () => {
  it('formats Vietnamese style', () => {
    expect(formatMoney(185000, 'vi')).toBe('185.000đ');
    expect(formatMoney(18420000, 'vi')).toBe('18.420.000đ');
  });
  it('formats English style', () => {
    expect(formatMoney(185000, 'en')).toBe('185,000 ₫');
  });
  it('rounds and handles zero / negatives', () => {
    expect(formatMoney(0, 'vi')).toBe('0đ');
    expect(formatMoney(999.6, 'en')).toBe('1,000 ₫');
    expect(formatMoney(-5000, 'vi')).toBe('-5.000đ');
  });
});

describe('parseMoneyInput', () => {
  it('keeps digits only', () => {
    expect(parseMoneyInput('185.000đ')).toBe(185000);
    expect(parseMoneyInput('')).toBe(0);
  });
});
