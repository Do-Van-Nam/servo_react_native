import { ok } from '@/core/types';

import { prefKeysForRole, withPref, type NotificationPrefs } from '../notification-prefs';
import { createNotificationPrefsUseCases } from '../use-cases';

import type { NotificationsRepository } from '../notifications-repository';

const prefs: NotificationPrefs = {
  orderReady: true,
  orderCreated: true,
  orderLate: true,
  callStaff: true,
  billRequested: true,
  reservationCreated: false,
};

describe('notification prefs', () => {
  it('lists only the types each role receives', () => {
    expect(prefKeysForRole('waiter')).toEqual(['orderReady', 'callStaff', 'billRequested']);
    expect(prefKeysForRole('chef')).toEqual(['orderCreated', 'orderLate']);
    expect(prefKeysForRole('manager')).toEqual([
      'orderCreated',
      'orderLate',
      'billRequested',
      'reservationCreated',
    ]);
  });

  it('changes one type and keeps the rest', () => {
    expect(withPref(prefs, 'reservationCreated', true)).toEqual({
      ...prefs,
      reservationCreated: true,
    });
  });

  it('saves the whole set when one type changes', async () => {
    const repository: NotificationsRepository = {
      getPrefs: jest.fn(async () => ok(prefs)),
      savePrefs: jest.fn(async (p: NotificationPrefs) => ok(p)),
    };
    const useCases = createNotificationPrefsUseCases(repository);
    await useCases.setPref(prefs, 'orderLate', false);
    expect(repository.savePrefs).toHaveBeenCalledWith({ ...prefs, orderLate: false });
  });
});
