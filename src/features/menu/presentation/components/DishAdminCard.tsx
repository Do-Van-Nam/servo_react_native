import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useLanguage } from '@/core/i18n';
import { formatMoney } from '@/core/utils';
import { Pressable, Text } from '@/design-system';

import { DishImage } from './DishImage';
import { dishName, type Dish } from '../../domain';

export interface DishAdminCardProps {
  dish: Dish;
  categoryLabel: string;
  onToggleStock: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Manager menu card (M3): photo 60, name 16/600, "Category · price" 12 tertiary, then
 * stock / edit / delete pills (7×12, 12 px). Pills keep the design size; hitSlop makes them 44 dp.
 */
export function DishAdminCard({
  dish,
  categoryLabel,
  onToggleStock,
  onEdit,
  onDelete,
}: DishAdminCardProps) {
  const { t } = useTranslation('menu');
  const { t: tc } = useTranslation();
  const { theme } = useUnistyles();
  const lang = useLanguage();
  const name = dishName(dish, lang);
  const stock = dish.inStock ? theme.colors.status.success : theme.colors.status.danger;
  const danger = theme.colors.status.danger;

  return (
    <View style={styles.card} testID={`dish-${dish.id}`}>
      <DishImage imageUrl={dish.imageUrl} size={theme.size.dishImageLg} />
      <View style={styles.body}>
        <Text variant="bodyLg" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="caption" tone="tertiary" numberOfLines={1}>
          {`${categoryLabel} · ${formatMoney(dish.price, lang)}`}
        </Text>
        <View style={styles.actions}>
          <Pill
            label={dish.inStock ? t('inStock') : t('soldOut')}
            bg={stock.bg}
            fg={stock.fg}
            bold
            onPress={onToggleStock}
            accessibilityRole="switch"
            accessibilityState={{ checked: dish.inStock }}
            accessibilityLabel={t('admin.stockToggle', { name })}
            testID={`dish-stock-${dish.id}`}
          />
          <Pill
            label={tc('edit')}
            bg={theme.colors.surface[2]}
            fg={theme.colors.text.primary}
            onPress={onEdit}
            accessibilityLabel={`${tc('edit')} ${name}`}
            testID={`dish-edit-${dish.id}`}
          />
          <Pill
            label={tc('delete')}
            bg={danger.bg}
            fg={danger.fg}
            onPress={onDelete}
            accessibilityLabel={`${tc('delete')} ${name}`}
            testID={`dish-delete-${dish.id}`}
          />
        </View>
      </View>
    </View>
  );
}

interface PillProps {
  label: string;
  bg: string;
  fg: string;
  bold?: boolean;
  onPress: () => void;
  accessibilityRole?: 'button' | 'switch';
  accessibilityState?: { checked: boolean };
  accessibilityLabel: string;
  testID: string;
}

function Pill({ label, bg, fg, bold = false, accessibilityRole = 'button', ...rest }: PillProps) {
  return (
    <Pressable
      hitSlop={PILL_HIT_SLOP}
      accessibilityRole={accessibilityRole}
      style={[styles.pill, { backgroundColor: bg }]}
      {...rest}
    >
      <Text variant="caption" weight={bold ? 'bold' : 'semibold'} color={fg} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Pills are 30 dp tall; 8 dp above and below reaches the 44 dp minimum hit target. */
const PILL_HIT_SLOP = 8;

const styles = StyleSheet.create((theme) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[14],
    padding: theme.space[14],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface[1],
  },
  body: { flex: 1, minWidth: 0 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space[8],
    marginTop: theme.space[8],
  },
  pill: {
    paddingVertical: 7,
    paddingHorizontal: theme.space[12],
    borderRadius: theme.radius.pill,
  },
}));
