import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pressable } from './Pressable';
import { Text } from './Text';
import { Icon } from '../icons/Icon';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

export interface PinPadProps {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  disabled?: boolean;
  deleteLabel: string;
}

/** 3-column keypad: keys 64 high, radius 20; blank at position 10, backspace at 12. */
export function PinPad({ onDigit, onDelete, disabled = false, deleteLabel }: PinPadProps) {
  const { theme } = useUnistyles();
  return (
    <View style={styles.grid}>
      {KEYS.map((k, i) => {
        if (k === '') return <View key={`blank-${i}`} style={styles.cell} />;
        const isDel = k === 'del';
        return (
          <View key={k} style={styles.cell}>
            <Pressable
              haptic
              disabled={disabled}
              onPress={() => (isDel ? onDelete() : onDigit(k))}
              accessibilityRole="keyboardkey"
              accessibilityLabel={isDel ? deleteLabel : k}
              testID={`pin-key-${k}`}
              style={[styles.key, isDel && styles.keyGhost]}
            >
              {isDel ? (
                <Icon name="backspace" size={26} color={theme.colors.text.secondary} />
              ) : (
                <Text variant="titleLg" weight="semibold" maxFontSizeMultiplier={1}>
                  {k}
                </Text>
              )}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

export interface PinDotsProps {
  length: number;
  filled: number;
  error?: boolean;
  accessibilityLabel?: string;
}

export function PinDots({ length, filled, error = false, accessibilityLabel }: PinDotsProps) {
  const { theme } = useUnistyles();
  return (
    <View style={styles.dots} accessible accessibilityLabel={accessibilityLabel}>
      {Array.from({ length }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i < filled && {
              backgroundColor: error ? theme.colors.status.danger.fg : theme.colors.text.primary,
            },
            error && { borderColor: theme.colors.status.danger.fg },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -theme.space[6] },
  cell: { width: '33.333%', padding: theme.space[6] },
  key: {
    height: theme.size.pinKey,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surface[1],
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyGhost: { backgroundColor: 'transparent' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: theme.space[14] },
  dot: {
    width: theme.size.pinDot,
    height: theme.size.pinDot,
    borderRadius: theme.size.pinDot / 2,
    borderWidth: theme.size.borderStrong,
    borderColor: theme.colors.border.strong,
  },
}));
