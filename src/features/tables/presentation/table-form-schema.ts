import { z } from 'zod';

import {
  TABLE_NAME_MAX,
  TABLE_SEATS_MAX,
  TABLE_SEATS_MIN,
  ZONES,
  type Table,
  type TableInput,
} from '../domain';

/** Error messages are keys of the `validation` i18n namespace. */
export const TABLE_FORM_ERRORS = ['required', 'tooLong', 'seats', 'duplicateTable'] as const;
export type TableFormError = (typeof TABLE_FORM_ERRORS)[number];

export const isTableFormError = (v: unknown): v is TableFormError =>
  typeof v === 'string' && (TABLE_FORM_ERRORS as readonly string[]).includes(v);

const inSeatRange = (v: string) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= TABLE_SEATS_MIN && n <= TABLE_SEATS_MAX;
};

export const TableFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'required' satisfies TableFormError)
    .max(TABLE_NAME_MAX, 'tooLong' satisfies TableFormError),
  seats: z
    .string()
    .trim()
    .regex(/^\d+$/, 'seats' satisfies TableFormError)
    .refine(inSeatRange, 'seats' satisfies TableFormError),
  zone: z.enum(ZONES),
});
export type TableFormValues = z.infer<typeof TableFormSchema>;

export const toFormValues = (table: Table | undefined): TableFormValues => ({
  name: table?.name ?? '',
  seats: table ? String(table.seats) : '',
  zone: table?.zone ?? 'indoor',
});

export const toTableInput = (values: TableFormValues): TableInput => ({
  name: values.name.trim(),
  seats: Number(values.seats),
  zone: values.zone,
});
