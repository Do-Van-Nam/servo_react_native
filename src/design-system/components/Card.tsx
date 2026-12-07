import { View, type StyleProp, type ViewStyle } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Pressable } from './Pressable';

import type { RadiusToken } from '../tokens/radius';
import type { SpaceToken } from '../tokens/spacing';
import type { ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  radius?: RadiusToken;
  padding?: SpaceToken;
  /** Colored border (order status, selected payment method). */
  borderColor?: string;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function Card({
  children,
  onPress,
  onLongPress,
  radius = 'lg',
  padding = 16,
  borderColor,
  backgroundColor,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: CardProps) {
  const { theme } = useUnistyles();
  const cardStyle = [
    styles.card,
    {
      borderRadius: theme.radius[radius],
      padding: theme.space[padding],
      borderColor: borderColor ?? 'transparent',
      backgroundColor: backgroundColor ?? theme.colors.surface[1],
    },
    style,
  ];
  if (!onPress && !onLongPress) {
    return (
      <View style={cardStyle} testID={testID} accessibilityLabel={accessibilityLabel}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      testID={testID}
      style={cardStyle}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: { borderWidth: theme.size.borderStrong },
}));
