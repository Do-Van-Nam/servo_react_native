import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { initials } from '@/core/utils';
import { Avatar, Button, Skeleton, Text } from '@/design-system';

import { formatPhone, type Staff } from '../../domain';

interface StaffRowProps {
  staff: Staff;
  /** The signed-in manager: shown with a "You" tag and cannot be deleted. */
  isSelf: boolean;
  onEdit: (staff: Staff) => void;
  onDelete: (staff: Staff) => void;
}

/** M2 row: avatar, name, phone · shift, role chip, Edit / Delete pills. */
export const StaffRow = memo(function StaffRow({ staff, isSelf, onEdit, onDelete }: StaffRowProps) {
  const { t } = useTranslation('staff');
  const { t: tc } = useTranslation();
  const { theme } = useUnistyles();
  const role = theme.colors.role[staff.role];
  const meta = `${formatPhone(staff.phone)} · ${tc(`shifts.${staff.shift}`)}`;
  return (
    <View style={styles.row} testID={`staff-${staff.id}`}>
      <Avatar initials={initials(staff.name)} color={role.avatar} size={theme.size.avatarMd} />
      <View style={styles.text}>
        <Text variant="bodyLg" numberOfLines={1}>
          {staff.name}
        </Text>
        <Text variant="caption" tone="secondary" style={styles.meta} numberOfLines={1}>
          {isSelf ? `${meta} · ${t('you')}` : meta}
        </Text>
      </View>
      <View style={[styles.roleChip, { backgroundColor: role.chipBg }]}>
        <Text variant="caption" weight="bold" color={role.chipFg} numberOfLines={1}>
          {tc(`roles.${staff.role}`)}
        </Text>
      </View>
      <View style={styles.actions}>
        <Button
          size="sm"
          variant="secondary"
          label={tc('edit')}
          onPress={() => onEdit(staff)}
          accessibilityLabel={t('editA11y', { name: staff.name })}
          testID={`staff-edit-${staff.id}`}
        />
        {isSelf ? null : (
          <Button
            size="sm"
            variant="danger"
            label={tc('delete')}
            onPress={() => onDelete(staff)}
            accessibilityLabel={t('deleteA11y', { name: staff.name })}
            testID={`staff-delete-${staff.id}`}
          />
        )}
      </View>
    </View>
  );
});

/** Loading placeholder with the row's footprint. */
export function StaffRowSkeleton() {
  const { theme } = useUnistyles();
  return (
    <View style={styles.row}>
      <Skeleton circle width={theme.size.avatarMd} height={theme.size.avatarMd} />
      <View style={[styles.text, styles.skeletonText]}>
        <Skeleton width="60%" height={theme.space[16]} />
        <Skeleton width="40%" height={theme.space[12]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.space[14],
    paddingVertical: theme.space[14],
    paddingHorizontal: theme.space[16],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface[1],
  },
  text: { flex: 1, minWidth: 120 },
  meta: { marginTop: theme.space[2] },
  skeletonText: { gap: theme.space[6] },
  roleChip: {
    paddingVertical: theme.space[6],
    paddingHorizontal: theme.space[12],
    borderRadius: theme.radius.pill,
  },
  actions: { flexDirection: 'row', gap: theme.space[8] },
}));
