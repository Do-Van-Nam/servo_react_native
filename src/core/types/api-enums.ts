import type { Role } from './role';
import type { Shift } from './shift';

/*
 * The API speaks UPPER_CASE enums (`WAITER`, `FULL_TIME`); the app keeps its own lower-case
 * vocabulary. These codecs are the only place the two meet (used by the data layers).
 */

export const API_ROLES = ['WAITER', 'CHEF', 'MANAGER', 'ADMIN'] as const;
export type ApiRole = (typeof API_ROLES)[number];

/** `ADMIN` has every manager permission and no screens of its own: it signs in as a manager. */
export const roleFromApi = (role: ApiRole): Role =>
  role === 'WAITER' ? 'waiter' : role === 'CHEF' ? 'chef' : 'manager';

export const roleToApi = (role: Role): Exclude<ApiRole, 'ADMIN'> =>
  role === 'waiter' ? 'WAITER' : role === 'chef' ? 'CHEF' : 'MANAGER';

export const API_SHIFTS = ['MORNING', 'AFTERNOON', 'EVENING', 'FULL_TIME'] as const;
export type ApiShift = (typeof API_SHIFTS)[number];

const SHIFT_FROM_API: Readonly<Record<ApiShift, Shift>> = {
  MORNING: 'morning',
  AFTERNOON: 'afternoon',
  EVENING: 'evening',
  FULL_TIME: 'fullTime',
};

/** Accounts without a shift (e.g. an admin) are shown as full time. */
export const shiftFromApi = (shift: ApiShift | null): Shift =>
  shift ? SHIFT_FROM_API[shift] : 'fullTime';

export const shiftToApi = (shift: Shift): ApiShift =>
  shift === 'fullTime' ? 'FULL_TIME' : (shift.toUpperCase() as Exclude<ApiShift, 'FULL_TIME'>);
