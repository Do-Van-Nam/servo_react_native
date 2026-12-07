import { FlashList } from '@shopify/flash-list';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useUseCases } from '@/composition';
import { useErrorMessage } from '@/core/error';
import { useLanguage } from '@/core/i18n';
import { navigation, PATHS } from '@/core/navigation';
import { Button, Chip, EmptyState, ErrorView, Skeleton, useDeviceLayout } from '@/design-system';
import { ScreenHeader, useUndoableDelete } from '@/shared';

import { categoryName, dishName, type Dish } from '../../domain';
import { DishAdminCard } from '../components/DishAdminCard';
import { useCategories, useDishes, useMenuStats, useSetDishStock } from '../hooks/use-menu';
import { menuKeys } from '../query-keys';

/** Design grid: `repeat(auto-fill, minmax(300px, 1fr))`. */
const MIN_CARD_WIDTH = 300;
const SKELETON_COUNT = 6;
const SKELETON_HEIGHT = 88;

/** M3 — manager menu: category filter, stock toggle, add / edit (form sheet), delete with undo. */
export function MenuAdminScreen() {
  const { t } = useTranslation('menu');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const lang = useLanguage();
  const errorMessage = useErrorMessage();
  const { width } = useDeviceLayout();
  const menu = useUseCases().menu;

  const categories = useCategories();
  const stats = useMenuStats();
  const [selected, setSelected] = useState<string | undefined>();
  // Falls back to the first category, also when the selected one was removed on the server.
  const categoryId =
    categories.data?.find((c) => c.id === selected)?.id ?? categories.data?.[0]?.id;
  const dishes = useDishes({ categoryId }, { enabled: categoryId !== undefined });
  const setStock = useSetDishStock();
  const undoable = useUndoableDelete({
    commit: (id) => menu.deleteDish(id),
    invalidate: [menuKeys.all()],
  });

  const visible = useMemo(
    () => dishes.dishes.filter((d) => !undoable.pendingIds.has(d.id)),
    [dishes.dishes, undoable.pendingIds],
  );
  const categoryLabel = categoryName(
    categories.data?.find((c) => c.id === categoryId),
    lang,
  );
  const contentWidth = width - theme.layout.contentHorizontal * 2;
  const columns = Math.max(1, Math.floor(contentWidth / MIN_CARD_WIDTH));

  const refresh = () => {
    void categories.refetch();
    void stats.refetch();
    void dishes.refetch();
  };

  const header = (
    <View style={styles.toolbar}>
      <Button
        label={t('admin.add')}
        icon="plus"
        variant="primary"
        onPress={() => navigation.navigate(PATHS.manager.menuForm())}
        testID="menu-add"
      />
      {categories.data?.map((c) => (
        <Chip
          key={c.id}
          label={categoryName(c, lang)}
          selected={c.id === categoryId}
          onPress={() => setSelected(c.id)}
          testID={`menu-category-${c.id}`}
        />
      ))}
    </View>
  );

  const failed = categories.isError ? categories.error : dishes.isError ? dishes.error : null;
  const loading = categories.isPending || (categoryId !== undefined && dishes.isPending);

  const renderItem = ({ item }: { item: Dish }) => (
    <View style={styles.cell}>
      <DishAdminCard
        dish={item}
        categoryLabel={categoryLabel}
        onToggleStock={() => setStock.mutate({ id: item.id, inStock: !item.inStock })}
        onEdit={() => navigation.navigate(PATHS.manager.menuForm(item.id))}
        onDelete={() => undoable.remove(item.id, dishName(item, lang))}
      />
    </View>
  );

  return (
    <View style={styles.root} testID="menu-admin">
      <ScreenHeader
        title={t('admin.title')}
        subtitle={
          stats.data
            ? t('admin.subtitle', { total: stats.data.total, soldOut: stats.data.soldOut })
            : undefined
        }
      />
      {failed ? (
        <View style={styles.state}>
          {header}
          <ErrorView
            title={te('title')}
            message={errorMessage(failed)}
            retryLabel={tc('retry')}
            onRetry={refresh}
            testID="menu-error"
          />
        </View>
      ) : loading ? (
        <View style={styles.state} testID="menu-loading">
          {header}
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <Skeleton key={i} height={SKELETON_HEIGHT} radius="lg" />
          ))}
        </View>
      ) : (
        <FlashList
          key={columns}
          data={visible}
          numColumns={columns}
          keyExtractor={(d) => d.id}
          renderItem={renderItem}
          ListHeaderComponent={<View style={styles.listHeader}>{header}</View>}
          ListEmptyComponent={
            <EmptyState
              title={t('emptyCategory')}
              icon="plate"
              actionLabel={t('admin.add')}
              onAction={() => navigation.navigate(PATHS.manager.menuForm())}
              testID="menu-empty"
            />
          }
          ListFooterComponent={
            dishes.isFetchingNextPage ? (
              <ActivityIndicator style={styles.footer} color={theme.colors.text.secondary} />
            ) : null
          }
          onEndReached={() => {
            if (dishes.hasNextPage && !dishes.isFetchingNextPage) void dishes.fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl
              refreshing={dishes.isRefetching && !dishes.isFetchingNextPage}
              onRefresh={refresh}
              tintColor={theme.colors.text.secondary}
              colors={[theme.colors.brand.default]}
              progressBackgroundColor={theme.colors.surface[1]}
            />
          }
          contentContainerStyle={styles.list}
          testID="menu-list"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.space[10],
    marginBottom: theme.space[14],
  },
  list: {
    paddingTop: theme.layout.contentTop,
    paddingBottom: theme.layout.contentBottom,
    paddingLeft: theme.layout.contentHorizontal - theme.space[4] + rt.insets.left,
    paddingRight: theme.layout.contentHorizontal - theme.space[4] + rt.insets.right,
  },
  // Half of the design's 10 dp grid gap on each side of a cell (rows and columns).
  cell: { paddingHorizontal: theme.space[4], paddingBottom: theme.space[10] },
  listHeader: { paddingHorizontal: theme.space[4] },
  state: {
    flex: 1,
    gap: theme.space[10],
    paddingTop: theme.layout.contentTop,
    paddingHorizontal: theme.layout.contentHorizontal,
  },
  footer: { paddingVertical: theme.space[16] },
}));
