import * as Haptics from 'expo-haptics';
import { Pressable as RNPressable, type PressableProps as RNPressableProps } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

export interface PressableProps extends RNPressableProps {
  /** Light haptic feedback on press (keys, primary actions). */
  haptic?: boolean;
}

/** Pressable with the design's pressed state (slight dim) and a minimum hit slop. */
export function Pressable({
  haptic,
  onPress,
  style,
  hitSlop = 6,
  disabled,
  ...rest
}: PressableProps) {
  return (
    <RNPressable
      hitSlop={hitSlop}
      disabled={disabled}
      onPress={(e) => {
        if (haptic) void Haptics.selectionAsync();
        onPress?.(e);
      }}
      style={(state) => [
        typeof style === 'function' ? style(state) : style,
        state.pressed && !disabled ? styles.pressed : null,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.82 },
});
