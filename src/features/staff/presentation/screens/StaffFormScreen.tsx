import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Controller, useForm, type UseFormSetError } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { PATHS, toHref } from '@/core/navigation';
import { isAppError, ROLES } from '@/core/types';
import { ChoiceField, EmptyState, Skeleton, TextField, toast } from '@/design-system';
import { FormSheet } from '@/shared';

import {
  emptyStaffForm,
  FORM_SHIFTS,
  formToDraft,
  NAME_MAX,
  staffFormSchema,
  staffToForm,
  type Shift,
  type StaffFormValues,
} from '../../domain';
import { useSaveStaff, useStaffMember } from '../hooks/use-staff';

const FIELDS = ['name', 'email', 'phone', 'role', 'shift', 'pin'] as const;
type Field = (typeof FIELDS)[number];
const isField = (key: string): key is Field => (FIELDS as readonly string[]).includes(key);

/** M5 (staff) — create (`/manager/staff/form`) or edit (`?id=`) in a form sheet. */
export function StaffFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useTranslation('staff');
  const { t: te } = useTranslation('errors');
  const { t: tc } = useTranslation();
  const router = useRouter();
  const member = useStaffMember(id);
  const errorMessage = useErrorMessage();
  const close = () =>
    router.canGoBack() ? router.back() : router.replace(toHref(PATHS.manager.staff));

  if (id && member.isPending) return <FormSkeleton title={t('editTitle')} onCancel={close} />;
  if (id && member.isError) {
    const notFound = member.error.kind === 'notFound';
    return (
      <View style={styles.state}>
        <EmptyState
          title={notFound ? t('notFound') : te('title')}
          message={notFound ? undefined : errorMessage(member.error)}
          icon="users"
          actionLabel={notFound ? tc('close') : tc('retry')}
          onAction={notFound ? close : () => void member.refetch()}
          testID="staff-form-error"
        />
      </View>
    );
  }
  return (
    <StaffForm
      key={member.data?.id ?? 'new'}
      id={id}
      initial={member.data ? staffToForm(member.data) : emptyStaffForm()}
      onDone={close}
    />
  );
}

function StaffForm({
  id,
  initial,
  onDone,
}: {
  id: string | undefined;
  initial: StaffFormValues;
  onDone: () => void;
}) {
  const mode = id ? 'edit' : 'create';
  const { t } = useTranslation('staff');
  const { t: tc } = useTranslation();
  const { t: tv } = useTranslation('validation');
  const errorMessage = useErrorMessage();
  const save = useSaveStaff(id);

  const form = useForm<StaffFormValues>({
    resolver: zodResolver(staffFormSchema(mode)),
    defaultValues: initial,
    mode: 'onTouched',
  });
  const { control, handleSubmit, formState, setError } = form;

  const roleOptions = useMemo(
    () => ROLES.map((value) => ({ value, label: tc(`roles.${value}`) })),
    [tc],
  );
  const shiftOptions = useMemo(() => {
    // Keep a legacy full-time value selectable when editing such an account.
    const values: readonly Shift[] =
      initial.shift === 'fullTime' ? [...FORM_SHIFTS, 'fullTime'] : FORM_SHIFTS;
    return values.map((value) => ({ value, label: tc(`shifts.${value}`) }));
  }, [initial.shift, tc]);

  const fieldError = (field: Field) => {
    const message = formState.errors[field]?.message;
    if (!message) return undefined;
    if (message === 'duplicateEmail') return t('duplicateEmail');
    if (message === 'duplicatePin') return t('duplicatePin');
    if (message === 'tooLong') return tv('tooLong', { max: NAME_MAX });
    if (message === 'required' || message === 'email' || message === 'phone' || message === 'pin') {
      return tv(message);
    }
    return message;
  };

  const onSubmit = handleSubmit((values) =>
    save.mutate(formToDraft(values, mode), {
      onSuccess: () => {
        toast.success(mode === 'create' ? tc('added') : tc('savedChanges'), t('updated'));
        onDone();
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError)) toast.error(errorMessage(error));
      },
    }),
  );

  return (
    <FormSheet
      title={mode === 'create' ? t('addTitle') : t('editTitle')}
      onCancel={onDone}
      onSave={() => void onSubmit()}
      saving={save.isPending}
      canSave={formState.isDirty}
      testID="staff-form"
    >
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <TextField
            label={t('nameLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            placeholder={t('namePlaceholder')}
            autoCapitalize="words"
            autoComplete="name"
            maxLength={NAME_MAX}
            error={fieldError('name')}
            testID="staff-name"
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <TextField
            label={t('emailLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            placeholder={t('emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={fieldError('email')}
            testID="staff-email"
          />
        )}
      />
      <Controller
        control={control}
        name="phone"
        render={({ field }) => (
          <TextField
            label={t('phoneLabel')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            placeholder={t('phonePlaceholder')}
            keyboardType="phone-pad"
            autoComplete="tel"
            error={fieldError('phone')}
            testID="staff-phone"
          />
        )}
      />
      {mode === 'create' ? (
        <Controller
          control={control}
          name="pin"
          render={({ field }) => (
            <TextField
              label={t('pinLabel')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t('pinPlaceholder')}
              helper={t('pinHint')}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              error={fieldError('pin')}
              testID="staff-pin"
            />
          )}
        />
      ) : null}
      <Controller
        control={control}
        name="role"
        render={({ field }) => (
          <ChoiceField
            label={t('roleLabel')}
            options={roleOptions}
            value={field.value}
            onChange={field.onChange}
            error={fieldError('role')}
            testID="staff-role"
          />
        )}
      />
      <Controller
        control={control}
        name="shift"
        render={({ field }) => (
          <ChoiceField
            label={t('shiftLabel')}
            options={shiftOptions}
            value={field.value}
            onChange={field.onChange}
            error={fieldError('shift')}
            testID="staff-shift"
          />
        )}
      />
    </FormSheet>
  );
}

/** 409 conflicts the API reports by code, and the field each one belongs to. */
const CONFLICT_FIELDS: Readonly<Record<string, { field: Field; message: string }>> = {
  EMAIL_TAKEN: { field: 'email', message: 'duplicateEmail' },
  STAFF_PIN_TAKEN: { field: 'pin', message: 'duplicatePin' },
};

/**
 * Puts backend errors under their fields: 400 `fieldErrors` and the 409 duplicate email / PIN.
 * Returns false when the error is not about a field, so the caller shows a toast instead.
 */
const applyServerErrors = (error: unknown, setError: UseFormSetError<StaffFormValues>) => {
  if (!isAppError(error)) return false;
  const conflict = error.code ? CONFLICT_FIELDS[error.code] : undefined;
  if (conflict) {
    setError(conflict.field, { type: 'server', message: conflict.message }, { shouldFocus: true });
    return true;
  }
  const fields = Object.keys(error.fieldErrors ?? {}).filter(isField);
  fields.forEach((key, index) => {
    // The API's messages are codes (`invalid_phone`): show this form's own message per field.
    const message = key === 'name' || key === 'role' || key === 'shift' ? 'required' : key;
    setError(key, { type: 'server', message }, { shouldFocus: index === 0 });
  });
  return fields.length > 0;
};

function FormSkeleton({ title, onCancel }: { title: string; onCancel: () => void }) {
  const { theme } = useUnistyles();
  return (
    <FormSheet title={title} onCancel={onCancel} onSave={() => {}} canSave={false}>
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} height={theme.size.pinKey} radius="md" />
      ))}
    </FormSheet>
  );
}

const styles = StyleSheet.create((theme) => ({
  state: { padding: theme.space[20] },
}));
