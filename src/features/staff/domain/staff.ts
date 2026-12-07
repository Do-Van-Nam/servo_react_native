import type { Role } from '@/core/types';

export const SHIFTS = ['morning', 'afternoon', 'evening', 'fullTime'] as const;
export type Shift = (typeof SHIFTS)[number];

/** Shifts offered by the form (design: morning / afternoon / evening). */
export const FORM_SHIFTS = ['morning', 'afternoon', 'evening'] as const satisfies readonly Shift[];

export interface Staff {
  readonly id: string;
  readonly name: string;
  /** Vietnamese mobile number, digits only: "0903118274". */
  readonly phone: string;
  readonly role: Role;
  readonly shift: Shift;
}

export interface StaffPage {
  readonly items: readonly Staff[];
  readonly page: number;
  readonly total: number;
  readonly hasMore: boolean;
}

/** What the manager submits when creating or editing a staff member. */
export interface StaffDraft {
  readonly name: string;
  readonly phone: string;
  readonly role: Role;
  readonly shift: Shift;
  /** Sign-in PIN; required on create, never sent on edit. */
  readonly pin?: string;
}

/** "0903118274" → "0903 118 274" (display only). */
export const formatPhone = (phone: string): string =>
  phone.length === 10 ? `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}` : phone;
