import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useLanguage } from '@/core/i18n';
import { localizedName } from '@/core/utils';
import { Text } from '@/design-system';

import { useNoteLabels } from './note-labels';

import type { OrderItem } from '../../domain';

export interface OrderItemsProps {
  items: readonly OrderItem[];
  /** `waiter` (W3: small, notes as a warning line) or `kitchen` (C1: large, gold note pill). */
  variant: 'waiter' | 'kitchen';
}

/** "2× Phở bò" lines with their kitchen notes. */
export function OrderItems({ items, variant }: OrderItemsProps) {
  const { t } = useTranslation('orders');
  const { theme } = useUnistyles();
  const lang = useLanguage();
  const notes = useNoteLabels();
  const kitchen = variant === 'kitchen';
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <View key={item.dishId} style={styles.row}>
          <Text
            variant={kitchen ? 'bodyLg' : 'bodySm'}
            weight={kitchen ? 'heavy' : 'bold'}
            tone="secondary"
            style={styles.qty}
          >
            {`${item.qty}×`}
          </Text>
          <View style={styles.body}>
            <Text variant={kitchen ? 'body' : 'bodySm'}>{localizedName(item, lang)}</Text>
            {item.notes.length > 0 ? (
              kitchen ? (
                <View style={styles.notes}>
                  {item.notes.map((note) => (
                    <View key={note} style={styles.notePill}>
                      <Text variant="caption" weight="bold" color={theme.colors.note.fg}>
                        {notes.label(note)}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text variant="caption" color={theme.colors.status.warning.fg}>
                  {t('notePrefix', { notes: notes.join(item.notes) })}
                </Text>
              )
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  list: { gap: theme.space[6] },
  row: { flexDirection: 'row', gap: theme.space[8] },
  qty: { minWidth: theme.size.tileSm + theme.space[2] },
  body: { flex: 1, gap: theme.space[4] },
  notes: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[4] },
  notePill: {
    paddingVertical: theme.space[2],
    paddingHorizontal: theme.space[8],
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.note.bg,
  },
}));
