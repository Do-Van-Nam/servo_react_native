import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { ChoiceField, EmptyState, ErrorView, Skeleton, TextField, toast } from '@/design-system';
import { FormSheet } from '@/shared';

import { TABLE_NAME_MAX, ZONES, type Table } from '../../domain';
import { useSaveTable, useTable } from '../hooks/use-tables';
import {
  isTableFormError,
  TableFormSchema,
  toFormValues,
  toTableInput,
  type TableFormValues,
} from '../table-form-schema';

const FIELD_SKELETON_HEIGHT = 80;

/** M5 — add / edit a table (`/manager/tables/form?id=`), shown as a form sheet. */
export function TableFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const query = useTable(id);

  if (!id) return <TableForm />;
  if (query.isPending) {
    return (
      <View style={styles.placeholder} testID="table-form-loading">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={FIELD_SKELETON_HEIGHT} radius="md" />
        ))}
      </View>
    );
  }
  if (query.isError && !query.data) {
    return (
      <View style={styles.placeholder}>
        <ErrorView
          compact
          title={te('title')}
          message={errorMessage(query.error)}
          retryLabel={tc('retry')}
          onRetry={() => void query.refetch()}
        />
      </View>
    );
  }
  if (!query.table) {
    return (
      <View style={styles.placeholder}>
        <EmptyState
          title={te('notFound')}
          actionLabel={tc('close')}
          onAction={() => router.back()}
          testID="table-form-missing"
        />
      </View>
    );
  }
  return <TableForm table={query.table} />;
}

function TableForm({ table }: { table?: Table }) {
  const { t } = useTranslation('tables');
  const { t: tc } = useTranslation();
  const { t: tv } = useTranslation('validation');
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const save = useSaveTable();
  const {
    control,
    handleSubmit,
    setError,
    formState: { isDirty },
  } = useForm<TableFormValues>({
    resolver: zodResolver(TableFormSchema),
    defaultValues: toFormValues(table),
    mode: 'onTouched',
  });

  const fieldError = (message: string | undefined) =>
    isTableFormError(message) ? tv(message, { max: TABLE_NAME_MAX }) : undefined;

  const onSave = handleSubmit((values) =>
    save.mutate(
      { id: table?.id, input: toTableInput(values) },
      {
        onSuccess: () => {
          toast.success(tc(table ? 'savedChanges' : 'added'), t('admin.updated'));
          router.back();
        },
        onError: (error) => {
          if (error.code === 'TABLE_EXISTS' || error.fieldErrors?.name) {
            setError('name', { message: 'duplicateTable' }, { shouldFocus: true });
          } else {
            toast.error(errorMessage(error));
          }
        },
      },
    ),
  );

  return (
    <FormSheet
      title={t(table ? 'admin.editTitle' : 'admin.addTitle')}
      onCancel={() => router.back()}
      onSave={() => void onSave()}
      saving={save.isPending}
      canSave={isDirty}
      testID="table-form"
    >
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            ref={field.ref}
            label={t('admin.nameLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldError(fieldState.error?.message)}
            placeholder="B07"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={TABLE_NAME_MAX}
            returnKeyType="next"
            testID="table-name"
          />
        )}
      />
      <Controller
        control={control}
        name="seats"
        render={({ field, fieldState }) => (
          <TextField
            ref={field.ref}
            label={t('admin.seatsLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldError(fieldState.error?.message)}
            placeholder="4"
            keyboardType="number-pad"
            testID="table-seats"
          />
        )}
      />
      <Controller
        control={control}
        name="zone"
        render={({ field }) => (
          <ChoiceField
            label={t('admin.zoneLabel')}
            options={ZONES.map((zone) => ({ value: zone, label: tc(`zones.${zone}`) }))}
            value={field.value}
            onChange={field.onChange}
            testID="table-zone"
          />
        )}
      />
    </FormSheet>
  );
}

const styles = StyleSheet.create((theme) => ({
  placeholder: {
    gap: theme.space[14],
    paddingTop: theme.space[22],
    paddingHorizontal: theme.space[20],
    paddingBottom: theme.space[24],
  },
}));
