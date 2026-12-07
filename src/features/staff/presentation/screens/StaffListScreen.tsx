import { FlashList } from '@shopify/flash-list';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useSessionUser } from '@/core/auth';
import { useErrorMessage } from '@/core/error';
import { navigation, PATHS } from '@/core/navigation';
import { Button, EmptyState, ErrorView } from '@/design-system';
import { ScreenHeader } from '@/shared';

import { StaffRow, StaffRowSkeleton } from '../components/StaffRow';
import { useDeleteStaff, useStaffList } from '../hooks/use-staff';

import type { Staff } from '../../domain';

const SKELETON_ROWS = 4;

/** M2 — staff accounts: add, edit (form sheet), delete with undo, infinite scroll. */
export function StaffListScreen() {
  const { t } = useTranslation('staff');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const errorMessage = useErrorMessage();
  const userId = useSessionUser()?.id;
  const list = useStaffList();
  const { pendingIds, remove } = useDeleteStaff();

  const visible = useMemo(
    () => list.items.filter((s) => !pendingIds.has(s.id)),
    [list.items, pendingIds],
  );
  const total = Math.max(0, list.total - pendingIds.size);

  const onEdit = useCallback((s: Staff) => navigation.navigate(PATHS.manager.staffForm(s.id)), []);
  const onDelete = useCallback((s: Staff) => remove(s.id, s.name), [remove]);

  const header = (
    <View style={styles.addRow}>
      <Button
        icon="plus"
        label={t('add')}
        onPress={() => navigation.navigate(PATHS.manager.staffForm())}
        testID="staff-add"
      />
    </View>
  );

  let body;
  if (list.isPending) {
    body = (
      <View style={styles.content}>
        {header}
        <View style={styles.list}>
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <StaffRowSkeleton key={i} />
          ))}
        </View>
      </View>
    );
  } else if (list.isError && list.items.length === 0) {
    body = (
      <View style={styles.content}>
        <ErrorView
          title={te('title')}
          message={errorMessage(list.error)}
          retryLabel={tc('retry')}
          onRetry={() => void list.refetch()}
          testID="staff-error"
        />
      </View>
    );
  } else {
    body = (
      <FlashList
        data={visible}
        keyExtractor={(s) => s.id}
        renderItem={({ item }) => (
          <StaffRow staff={item} isSelf={item.id === userId} onEdit={onEdit} onDelete={onDelete} />
        )}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            title={t('empty')}
            message={t('emptyHint')}
            icon="users"
            dashed
            testID="staff-empty"
          />
        }
        ListFooterComponent={
          list.isFetchingNextPage ? (
            <ActivityIndicator style={styles.footer} color={theme.colors.text.secondary} />
          ) : null
        }
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching && !list.isFetchingNextPage}
            onRefresh={() => void list.refetch()}
            tintColor={theme.colors.text.secondary}
            colors={[theme.colors.brand.default]}
            progressBackgroundColor={theme.colors.surface[1]}
          />
        }
        contentContainerStyle={styles.listContent}
        accessibilityLabel={t('listA11y')}
        testID="staff-list"
      />
    );
  }

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={t('title')}
        subtitle={list.isPending ? undefined : t('subtitle', { count: total })}
      />
      {body}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create((theme, rt) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  content: {
    paddingTop: theme.layout.contentTop,
    paddingLeft: theme.layout.contentHorizontal + rt.insets.left,
    paddingRight: theme.layout.contentHorizontal + rt.insets.right,
  },
  listContent: {
    paddingTop: theme.layout.contentTop,
    paddingBottom: theme.layout.contentBottom,
    paddingLeft: theme.layout.contentHorizontal + rt.insets.left,
    paddingRight: theme.layout.contentHorizontal + rt.insets.right,
  },
  addRow: { flexDirection: 'row', marginBottom: theme.space[14] },
  list: { gap: theme.space[8] },
  separator: { height: theme.space[8] },
  footer: { paddingVertical: theme.space[16] },
}));
