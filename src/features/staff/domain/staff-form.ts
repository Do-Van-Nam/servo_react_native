import { z } from 'zod';

import { ROLES } from '@/core/types';

import { SHIFTS, type Staff, type StaffDraft } from './staff';

/**
 * Validation for the staff form (M5). Messages are i18n keys of the `validation` namespace,
 * translated by the screen.
 */
export const NAME_MAX = 60;

/** Users may type spaces or dots between digit groups ("0903 118 274"). */
const digits = (value: string) => value.replace(/[\s.]/g, '');

const base = {
  name: z.string().trim().min(1, 'required').max(NAME_MAX, 'tooLong'),
  email: z
    .string()
    .trim()
    .min(1, 'required')
    // Empty input is already reported as `required`.
    .refine((v) => v === '' || z.email().safeParse(v).success, 'email'),
  phone: z
    .string()
    .trim()
    .min(1, 'required')
    // Empty input is already reported as `required`.
    .refine((v) => digits(v) === '' || /^0\d{9}$/.test(digits(v)), 'phone'),
  role: z.enum(ROLES, { error: 'required' }),
  shift: z.enum(SHIFTS, { error: 'required' }),
};

const PIN_PATTERN = /^\d{4}$/;

/** The PIN is asked (and required) only when creating an account. */
export const staffFormSchema = (mode: 'create' | 'edit') =>
  z.object({ ...base, pin: z.string() }).superRefine((values, ctx) => {
    if (mode === 'create' && !PIN_PATTERN.test(values.pin)) {
      ctx.addIssue({ code: 'custom', path: ['pin'], message: 'pin' });
    }
  });

export type StaffFormValues = z.input<ReturnType<typeof staffFormSchema>>;

export const emptyStaffForm = (): StaffFormValues => ({
  name: '',
  email: '',
  phone: '',
  role: 'waiter',
  shift: 'morning',
  pin: '',
});

export const staffToForm = (staff: Staff): StaffFormValues => ({
  name: staff.name,
  email: staff.email,
  phone: staff.phone,
  role: staff.role,
  shift: staff.shift,
  pin: '',
});

/** Normalizes validated form values into the draft sent to the backend. */
export const formToDraft = (values: StaffFormValues, mode: 'create' | 'edit'): StaffDraft => ({
  name: values.name.trim(),
  email: values.email.trim().toLowerCase(),
  phone: digits(values.phone),
  role: values.role,
  shift: values.shift,
  ...(mode === 'create' && values.pin ? { pin: values.pin } : {}),
});
