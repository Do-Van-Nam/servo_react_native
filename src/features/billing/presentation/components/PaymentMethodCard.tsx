import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native-unistyles';

import { Pressable, Text } from '@/design-system';

import type { PaymentMethod } from '../../domain';

interface PaymentMethodCardProps {
  method: PaymentMethod;
  selected: boolean;
  onSelect: (method: PaymentMethod) => void;
  disabled?: boolean;
}

/** Payment method option (W4): name + hint; selected = brand soft fill with a brand border. */
export function PaymentMethodCard({
  method,
  selected,
  onSelect,
  disabled,
}: PaymentMethodCardProps) {
  const { t } = useTranslation('billing');
  return (
    <Pressable
      onPress={() => onSelect(method)}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={`${t(`methods.${method}`)}, ${t(`methodHints.${method}`)}`}
      style={[styles.card, selected && styles.selected]}
      testID={`pay-method-${method}`}
    >
      <Text weight="bold">{t(`methods.${method}`)}</Text>
      <Text variant="caption" tone="secondary" style={styles.hint}>
        {t(`methodHints.${method}`)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    padding: theme.space[16],
    borderRadius: theme.radius.lg,
    borderWidth: theme.size.borderStrong,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface[1],
  },
  selected: {
    borderColor: theme.colors.brand.strong,
    backgroundColor: theme.colors.brand.soft,
  },
  hint: { marginTop: theme.space[2] },
}));
