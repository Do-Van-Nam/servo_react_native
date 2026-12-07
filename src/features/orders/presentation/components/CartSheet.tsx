import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useLanguage } from '@/core/i18n';
import { formatMoney, localizedName } from '@/core/utils';
import { BottomSheet, Button, Chip, EmptyState, IconButton, Text } from '@/design-system';

import { useNoteLabels } from './note-labels';
import {
  cartTotal,
  lineAmount,
  NOTE_CODES,
  type Cart,
  type CartLine,
  type NoteCode,
} from '../../domain';

export interface CartSheetProps {
  visible: boolean;
  onClose: () => void;
  tableName: string;
  cart: Cart;
  sending: boolean;
  onChangeQty: (dishId: string, delta: number) => void;
  onToggleNote: (dishId: string, note: NoteCode) => void;
  onSend: () => void;
}

/** W2a — cart review: −/＋ per line (0 removes it), kitchen note chips, subtotal, "Gửi bếp". */
export function CartSheet({
  visible,
  onClose,
  tableName,
  cart,
  sending,
  onChangeQty,
  onToggleNote,
  onSend,
}: CartSheetProps) {
  const { t } = useTranslation('orders');
  const { t: tc } = useTranslation();
  const lang = useLanguage();
  const total = formatMoney(cartTotal(cart), lang);

  const footer = (
    <View style={styles.footer}>
      <View style={styles.subtotal}>
        <Text variant="body" weight="regular" tone="secondary">
          {t('subtotal')}
        </Text>
        <Text variant="numberLg" testID="cart-total">
          {total}
        </Text>
      </View>
      <Button
        label={sending ? t('sending') : t('sendKitchen')}
        icon="flame"
        variant="primary"
        size="lg"
        fullWidth
        loading={sending}
        disabled={cart.length === 0 || sending}
        onPress={onSend}
        testID="cart-send"
      />
    </View>
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('cart')}
      subtitle={tc('tableName', { name: tableName })}
      footer={footer}
      closeLabel={tc('close')}
      testID="cart-sheet"
    >
      {cart.length === 0 ? (
        <EmptyState icon="plate" title={t('cartEmpty')} testID="cart-empty" />
      ) : (
        <View style={styles.lines}>
          {cart.map((line) => (
            <CartLineRow
              key={line.dishId}
              line={line}
              onChangeQty={onChangeQty}
              onToggleNote={onToggleNote}
            />
          ))}
        </View>
      )}
    </BottomSheet>
  );
}

interface CartLineRowProps {
  line: CartLine;
  onChangeQty: CartSheetProps['onChangeQty'];
  onToggleNote: CartSheetProps['onToggleNote'];
}

function CartLineRow({ line, onChangeQty, onToggleNote }: CartLineRowProps) {
  const { t } = useTranslation('orders');
  const { theme } = useUnistyles();
  const lang = useLanguage();
  const notes = useNoteLabels();
  const name = localizedName(line, lang);
  const summary = [formatMoney(lineAmount(line), lang), notes.join(line.notes)]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.line} testID={`cart-line-${line.dishId}`}>
      <View style={styles.lineTop}>
        <View style={styles.lineText}>
          <Text variant="bodyLg" numberOfLines={2}>
            {name}
          </Text>
          <Text variant="caption" tone="tertiary" numberOfLines={2}>
            {summary}
          </Text>
        </View>
        <View style={styles.stepper}>
          <IconButton
            icon="minus"
            shape="rounded"
            variant="muted"
            size={theme.size.stepper}
            accessibilityLabel={`${t('decrease')}, ${name}`}
            onPress={() => onChangeQty(line.dishId, -1)}
            testID={`cart-dec-${line.dishId}`}
          />
          <Text
            variant="amount"
            align="center"
            style={styles.qty}
            accessibilityLabel={`${name}: ${line.qty}`}
            testID={`cart-qty-${line.dishId}`}
          >
            {line.qty}
          </Text>
          <IconButton
            icon="add"
            shape="rounded"
            variant="brand"
            size={theme.size.stepper}
            accessibilityLabel={`${t('increase')}, ${name}`}
            onPress={() => onChangeQty(line.dishId, 1)}
            testID={`cart-inc-${line.dishId}`}
          />
        </View>
      </View>
      <View style={styles.notes} accessibilityRole="list">
        {NOTE_CODES.map((note) => (
          <Chip
            key={note}
            label={notes.label(note)}
            tone="note"
            size="sm"
            surface={3}
            selected={line.notes.includes(note)}
            onPress={() => onToggleNote(line.dishId, note)}
            testID={`cart-note-${line.dishId}-${note}`}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  lines: { gap: theme.space[10] },
  line: {
    gap: theme.space[12],
    padding: theme.space[14],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface[2],
  },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: theme.space[12] },
  lineText: { flex: 1, gap: theme.space[2] },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: theme.space[8] },
  qty: { minWidth: theme.size.tileSm },
  notes: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[6] },
  footer: { gap: theme.space[14] },
  subtotal: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
}));
