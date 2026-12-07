import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { useLanguage } from '@/core/i18n';
import { navigation, PATHS } from '@/core/navigation';
import { AutoGrid, Chip, EmptyState, ErrorView, Screen, Skeleton, toast } from '@/design-system';
import { categoryName, dishName, useCategories, useDishes, type Dish } from '@/features/menu';
import { useTables } from '@/features/tables';
import { ScreenHeader } from '@/shared';

import { cartCount, cartTotal, qtyOf } from '../../domain';
import { CartBar } from '../components/CartBar';
import { CartSheet } from '../components/CartSheet';
import { DishCard } from '../components/DishCard';
import { usePlaceOrder } from '../hooks/use-place-order';
import { cartActions, useCart, useLastTableId } from '../store/cart-store';

/** Design: dish grid `repeat(auto-fill, minmax(280px, 1fr))`. */
const DISH_MIN_WIDTH = 280;
const SKELETON_COUNT = 6;

/**
 * W2 — ordering for one table (`?tableId=`). Without a table it reopens the last one (G5),
 * otherwise asks the waiter to pick a table on W1.
 */
export function OrderScreen() {
  const { t } = useTranslation('orders');
  const { t: tc } = useTranslation();
  const params = useLocalSearchParams<{ tableId?: string }>();
  const lastTableId = useLastTableId();
  const tables = useTables();

  const tableId = params.tableId ?? lastTableId ?? undefined;
  const table = tableId ? tables.data?.find((x) => x.id === tableId) : undefined;

  useEffect(() => {
    if (params.tableId) cartActions.setLastTable(params.tableId);
  }, [params.tableId]);

  const toFloorMap = () => navigation.navigate(PATHS.waiter.tables);

  if (!tableId || (tables.data && !table)) {
    return (
      <View style={styles.root}>
        <ScreenHeader title={tc('table')} />
        <Screen testID="order-no-table">
          <EmptyState
            icon="grid"
            title={t('noTable')}
            actionLabel={t('noTableAction')}
            onAction={toFloorMap}
            testID="order-no-table-empty"
          />
        </Screen>
      </View>
    );
  }

  return <TableOrder tableId={tableId} tableName={table?.name ?? ''} onBack={toFloorMap} />;
}

interface TableOrderProps {
  tableId: string;
  tableName: string;
  onBack: () => void;
}

function TableOrder({ tableId, tableName, onBack }: TableOrderProps) {
  const { t } = useTranslation('orders');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const { theme } = useUnistyles();
  const lang = useLanguage();
  const errorMessage = useErrorMessage();
  const categories = useCategories();
  const [picked, setPicked] = useState<string>();
  const categoryId = picked ?? categories.data?.[0]?.id;
  const dishes = useDishes({ categoryId }, { enabled: categoryId !== undefined });
  const cart = useCart(tableId);
  const placeOrder = usePlaceOrder();
  const [cartOpen, setCartOpen] = useState(false);

  // The order screen shows a whole category at once: keep loading pages until the last one.
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = dishes;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const add = (dish: Dish) => {
    if (!dish.inStock) {
      toast.show({
        title: t('outOfStock'),
        message: t('outOfStockSub', { name: dishName(dish, lang) }),
        tone: 'error',
      });
      return;
    }
    cartActions.add(tableId, dish);
  };

  const send = () =>
    placeOrder.mutate(
      { tableId, cart },
      {
        onSuccess: () => setCartOpen(false),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  const refresh = () => {
    void categories.refetch();
    void dishes.refetch();
  };

  const count = cartCount(cart);
  const barSpace =
    count > 0 ? theme.size.avatarSm + theme.space[16] * 2 + theme.layout.floatingInset * 2 : 0;

  const renderDishes = () => {
    const query = categories.isError && !categories.data ? categories : dishes;
    if (query.isError && !query.data) {
      return (
        <ErrorView
          title={te('title')}
          message={errorMessage(query.error)}
          retryLabel={tc('retry')}
          onRetry={refresh}
          testID="order-error"
        />
      );
    }
    if (categories.isPending) return <DishSkeleton />;
    if (categoryId !== undefined && dishes.isPending) return <DishSkeleton />;
    if (dishes.dishes.length === 0) {
      return <EmptyState icon="plate" title={t('noDishes')} testID="order-dishes-empty" />;
    }
    return (
      <AutoGrid minItemWidth={DISH_MIN_WIDTH} gap={10} testID="order-dishes">
        {dishes.dishes.map((dish) => (
          <DishCard key={dish.id} dish={dish} qty={qtyOf(cart, dish.id)} onAdd={add} />
        ))}
      </AutoGrid>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={tableName ? t('orderTitle', { name: tableName }) : tc('table')}
        subtitle={t('orderSubtitle')}
        back
        onBack={onBack}
      />
      <Screen
        refreshing={categories.isRefetching || (dishes.isRefetching && !isFetchingNextPage)}
        onRefresh={refresh}
        bottomInset={barSpace}
        contentStyle={styles.content}
        testID="order-screen"
      >
        {categories.data && categories.data.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            accessibilityRole="tablist"
            testID="order-categories"
          >
            {categories.data.map((category) => (
              <Chip
                key={category.id}
                label={categoryName(category, lang)}
                selected={category.id === categoryId}
                onPress={() => setPicked(category.id)}
                testID={`category-${category.id}`}
              />
            ))}
          </ScrollView>
        ) : null}
        {renderDishes()}
      </Screen>
      {count > 0 ? (
        <CartBar
          count={count}
          total={cartTotal(cart)}
          tableName={tableName}
          onPress={() => setCartOpen(true)}
        />
      ) : null}
      <CartSheet
        visible={cartOpen}
        onClose={() => setCartOpen(false)}
        tableName={tableName}
        cart={cart}
        sending={placeOrder.isPending}
        onChangeQty={(dishId, delta) => cartActions.changeQty(tableId, dishId, delta)}
        onToggleNote={(dishId, note) => cartActions.toggleNote(tableId, dishId, note)}
        onSend={send}
      />
    </View>
  );
}

function DishSkeleton() {
  const { theme } = useUnistyles();
  return (
    <View testID="order-loading">
      <AutoGrid minItemWidth={DISH_MIN_WIDTH} gap={10}>
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <Skeleton key={i} height={theme.size.addButton + theme.space[12] * 2} radius="lg" />
        ))}
      </AutoGrid>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  content: { gap: theme.space[16] },
  chips: { gap: theme.space[8] },
}));
