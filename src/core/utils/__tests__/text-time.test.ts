import { backoffDelay, initials, localizedName, minutesSince, secondaryName } from '..';

describe('text utils', () => {
  it('builds initials from the last two words', () => {
    expect(initials('Nguyễn Thị Linh')).toBe('TL');
    expect(initials('An')).toBe('A');
  });
  it('picks localized names', () => {
    const dish = { nameVi: 'Bò lúc lắc', nameEn: 'Shaking beef' };
    expect(localizedName(dish, 'vi')).toBe('Bò lúc lắc');
    expect(localizedName(dish, 'en')).toBe('Shaking beef');
    expect(secondaryName(dish, 'vi')).toBe('Shaking beef');
    expect(localizedName({ nameVi: 'Nem', nameEn: '' }, 'en')).toBe('Nem');
  });
});

describe('time utils', () => {
  it('computes whole minutes since a timestamp', () => {
    const now = Date.parse('2026-01-01T10:15:30Z');
    expect(minutesSince('2026-01-01T10:00:00Z', now)).toBe(15);
    expect(minutesSince('2026-01-01T11:00:00Z', now)).toBe(0);
    expect(minutesSince('garbage', now)).toBe(0);
  });
  it('caps exponential backoff', () => {
    expect(backoffDelay(0, 300, 5000, () => 1)).toBe(300);
    expect(backoffDelay(10, 300, 5000, () => 1)).toBe(5000);
    expect(backoffDelay(3, 300, 5000, () => 0)).toBe(0);
  });
});
