import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { useLanguage } from '@/core/i18n';
import { isAppError } from '@/core/types';
import { ChoiceField, ErrorView, Skeleton, TextField, toast } from '@/design-system';
import { FormSheet } from '@/shared';

import {
  categoryName,
  DISH_NAME_MAX,
  DishFormSchema,
  emptyDishForm,
  fromDishForm,
  toDishForm,
  toDraft,
  type Dish,
  type DishFormValues,
} from '../../domain';
import { useCategories, useDish, useSaveDish } from '../hooks/use-menu';

const FORM_FIELDS = ['nameVi', 'nameEn', 'price', 'categoryId', 'inStock'] as const;
const isFormField = (k: string): k is (typeof FORM_FIELDS)[number] =>
  (FORM_FIELDS as readonly string[]).includes(k);

/** M5 — add / edit a dish (`/manager/menu/form?id=`), shown as a form sheet. */
export function DishFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const errorMessage = useErrorMessage();
  const dish = useDish(id);

  if (id === undefined) return <DishForm />;
  if (dish.isError) {
    return (
      <View style={styles.state}>
        <ErrorView
          compact
          title={te('title')}
          message={errorMessage(dish.error)}
          retryLabel={tc('retry')}
          onRetry={() => void dish.refetch()}
        />
      </View>
    );
  }
  if (!dish.data) {
    return (
      <View style={styles.state} accessibilityLabel={tc('loading')} testID="dish-form-loading">
        <Skeleton height={28} width="50%" />
        {FORM_FIELDS.map((f) => (
          <Skeleton key={f} height={60} radius="md" />
        ))}
      </View>
    );
  }
  return <DishForm dish={dish.data} key={dish.data.id} />;
}

function DishForm({ dish }: { dish?: Dish }) {
  const { t } = useTranslation('menu');
  const { t: tc } = useTranslation();
  const { t: tv } = useTranslation('validation');
  const lang = useLanguage();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const categories = useCategories();
  const save = useSaveDish(dish?.id);
  const close = () => router.back();

  const {
    control,
    handleSubmit,
    reset,
    setError,
    getValues,
    formState: { errors, isDirty },
  } = useForm<DishFormValues>({
    resolver: zodResolver(DishFormSchema),
    defaultValues: dish ? toDishForm(toDraft(dish)) : emptyDishForm(),
  });

  // New dish: preselect the first category once categories are loaded.
  const firstCategory = categories.data?.[0]?.id;
  useEffect(() => {
    if (!dish && firstCategory && !getValues('categoryId')) {
      reset({ ...getValues(), categoryId: firstCategory }, { keepDirty: true });
    }
  }, [dish, firstCategory, getValues, reset]);

  const message = (key: string | undefined) =>
    key ? tv(key as 'required', { max: DISH_NAME_MAX }) : undefined;

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync(fromDishForm(values));
      toast.success(dish ? tc('savedChanges') : tc('added'), t('admin.updated'));
      close();
    } catch (error) {
      if (!isAppError(error)) throw error;
      const fieldErrors = Object.entries(error.fieldErrors ?? {}).filter(([k]) => isFormField(k));
      fieldErrors.forEach(([field, msg]) => {
        if (isFormField(field)) setError(field, { message: msg });
      });
      if (fieldErrors.length === 0) toast.error(errorMessage(error));
    }
  });

  return (
    <FormSheet
      title={dish ? t('admin.editTitle') : t('admin.addTitle')}
      onCancel={close}
      onSave={() => void onSubmit()}
      saving={save.isPending}
      canSave={isDirty}
      testID="dish-form"
    >
      <Controller
        control={control}
        name="nameVi"
        render={({ field }) => (
          <TextField
            label={t('admin.nameViLabel')}
            placeholder={t('admin.nameViPlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={message(errors.nameVi?.message)}
            maxLength={DISH_NAME_MAX}
            returnKeyType="next"
            testID="dish-name-vi"
          />
        )}
      />
      <Controller
        control={control}
        name="nameEn"
        render={({ field }) => (
          <TextField
            label={t('admin.nameEnLabel')}
            placeholder={t('admin.nameEnPlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={message(errors.nameEn?.message)}
            maxLength={DISH_NAME_MAX}
            autoCapitalize="words"
            testID="dish-name-en"
          />
        )}
      />
      <Controller
        control={control}
        name="price"
        render={({ field }) => (
          <TextField
            label={t('admin.priceLabel')}
            placeholder={t('admin.pricePlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={message(errors.price?.message)}
            keyboardType="number-pad"
            testID="dish-price"
          />
        )}
      />
      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <ChoiceField
            label={t('admin.categoryLabel')}
            options={(categories.data ?? []).map((c) => ({
              value: c.id,
              label: categoryName(c, lang),
            }))}
            value={field.value}
            onChange={field.onChange}
            error={message(errors.categoryId?.message)}
            testID="dish-category"
          />
        )}
      />
      <Controller
        control={control}
        name="inStock"
        render={({ field }) => (
          <ChoiceField
            label={t('admin.stockLabel')}
            options={[
              { value: true, label: t('inStock') },
              { value: false, label: t('soldOut') },
            ]}
            value={field.value}
            onChange={field.onChange}
            testID="dish-stock"
          />
        )}
      />
    </FormSheet>
  );
}

const styles = StyleSheet.create((theme) => ({
  state: {
    gap: theme.space[14],
    paddingTop: theme.space[22],
    paddingHorizontal: theme.space[20],
    paddingBottom: theme.space[24],
  },
}));
