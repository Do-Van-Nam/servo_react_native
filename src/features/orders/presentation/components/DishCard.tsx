import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useLanguage } from '@/core/i18n';
import { formatMoney, localizedName, secondaryName } from '@/core/utils';
import { IconButton, Text } from '@/design-system';
import { DishImage, type Dish } from '@/features/menu';

export interface DishCardProps {
  dish: Dish;
  /** Portions of this dish already in the cart (shown on the green button). */
  qty: number;
  onAdd: (dish: Dish) => void;
}

/** W2 dish card: photo, both names, price and the ＋ / qty / ✕ (sold out) button. */
export function DishCard({ dish, qty, onAdd }: DishCardProps) {
  const { t } = useTranslation('orders');
  const { theme } = useUnistyles();
  const lang = useLanguage();
  const name = localizedName(dish, lang);
  const price = formatMoney(dish.price, lang);

  const button = !dish.inStock
    ? { variant: 'muted' as const, icon: 'close' as const, a11y: t('outOfStockSub', { name }) }
    : qty > 0
      ? { variant: 'success' as const, label: String(qty), a11y: t('inCart', { name, count: qty }) }
      : { variant: 'brand' as const, icon: 'add' as const, a11y: t('addDish', { name }) };

  return (
    <View style={styles.card} testID={`dish-${dish.id}`}>
      <DishImage imageUrl={dish.imageUrl} />
      <View style={styles.body}>
        <Text variant="bodyLg" tone={dish.inStock ? 'primary' : 'tertiary'} numberOfLines={2}>
          {name}
        </Text>
        <Text variant="caption" tone="tertiary" numberOfLines={1}>
          {dish.inStock ? secondaryName(dish, lang) : t('outOfStock')}
        </Text>
        <Text variant="body" weight="bold" tone={dish.inStock ? 'primary' : 'tertiary'}>
          {price}
        </Text>
      </View>
      <IconButton
        shape="rounded"
        size={theme.size.addButton}
        variant={button.variant}
        icon={'icon' in button ? button.icon : undefined}
        label={'label' in button ? button.label : undefined}
        accessibilityLabel={`${button.a11y}, ${price}`}
        onPress={() => onAdd(dish)}
        testID={`dish-add-${dish.id}`}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[14],
    paddingVertical: theme.space[12],
    paddingHorizontal: theme.space[14],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface[1],
  },
  body: { flex: 1, gap: theme.space[2] },
}));
