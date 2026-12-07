import { z } from 'zod';

import { parseMoneyInput } from '@/core/utils';

import type { DishDraft } from './menu';

export const DISH_NAME_MAX = 60;

/**
 * Dish form (M5). Messages are i18n keys in the `validation` namespace; the screen translates them.
 * Price is typed as text ("185.000") and parsed to an integer VND amount.
 */
export const DishFormSchema = z.object({
  nameVi: z.string().trim().min(1, 'required').max(DISH_NAME_MAX, 'tooLong'),
  nameEn: z.string().trim().max(DISH_NAME_MAX, 'tooLong'),
  price: z.string().refine((v) => parseMoneyInput(v) > 0, 'price'),
  categoryId: z.string().min(1, 'required'),
  inStock: z.boolean(),
});

export type DishFormValues = z.infer<typeof DishFormSchema>;

export const emptyDishForm = (categoryId = ''): DishFormValues => ({
  nameVi: '',
  nameEn: '',
  price: '',
  categoryId,
  inStock: true,
});

export const toDishForm = (draft: DishDraft): DishFormValues => ({
  nameVi: draft.nameVi,
  nameEn: draft.nameEn,
  price: String(draft.price),
  categoryId: draft.categoryId,
  inStock: draft.inStock,
});

export const fromDishForm = (values: DishFormValues): DishDraft => ({
  nameVi: values.nameVi.trim(),
  nameEn: values.nameEn.trim(),
  price: parseMoneyInput(values.price),
  categoryId: values.categoryId,
  inStock: values.inStock,
});
