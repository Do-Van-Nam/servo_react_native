import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useLanguage } from '@/core/i18n';
import { formatMoney } from '@/core/utils';
import { Pressable, Text, withAlpha } from '@/design-system';

/** Translucent white of the count tile on the brand bar (design: rgba(255,255,255,.18)). */
const COUNT_TILE_ALPHA = 0.18;

export interface CartBarProps {
  count: number;
  total: number;
  tableName: string;
  onPress: () => void;
}

/** Floating brand bar above the tab bar: portions, "Xem giỏ order", table and total. */
export function CartBar({ count, total, tableName, onPress }: CartBarProps) {
  const { t } = useTranslation('orders');
  const lang = useLanguage();
  const amount = formatMoney(total, lang);
  return (
    <Pressable
      onPress={onPress}
      haptic
      accessibilityRole="button"
      accessibilityLabel={t('cartSummary', { count, total: amount })}
      accessibilityHint={t('viewCart')}
      style={styles.bar}
      testID="cart-bar"
    >
      <View style={styles.count}>
        <Text variant="body" weight="heavy" tone="onBrand">
          {count}
        </Text>
      </View>
      <View style={styles.body}>
        <Text variant="body" weight="bold" tone="onBrand" numberOfLines={1}>
          {t('viewCart')}
        </Text>
        <Text variant="caption" tone="onBrandMuted" numberOfLines={1}>
          {t('cartBarSub', { name: tableName })}
        </Text>
      </View>
      <Text variant="amount" tone="onBrand">
        {amount}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: {
    position: 'absolute',
    left: theme.layout.floatingInset,
    right: theme.layout.floatingInset,
    bottom: theme.layout.floatingInset,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[12],
    paddingVertical: theme.space[16],
    paddingHorizontal: theme.space[18],
    borderRadius: theme.radius.cardLg,
    backgroundColor: theme.colors.brand.default,
    ...theme.shadow.floating,
  },
  count: {
    width: theme.size.avatarSm,
    height: theme.size.avatarSm,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withAlpha(theme.colors.text.onBrand, COUNT_TILE_ALPHA),
  },
  body: { flex: 1 },
}));
