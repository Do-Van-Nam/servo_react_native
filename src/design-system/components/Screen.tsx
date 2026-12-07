import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { Keyframe } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { ReactNode } from 'react';

export interface ScreenProps {
  children: ReactNode;
  /** Scrollable content (default). Lists (FlashList) pass `scroll={false}` and handle their own scrolling. */
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Content padding 16×18 (design). */
  padded?: boolean;
  /** Center content horizontally with a max width (receipt, PIN, payment). */
  maxWidth?: number;
  /** Extra bottom space, e.g. for a floating cart bar. */
  bottomInset?: number;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Screen entrance: `svIn` 280ms (opacity 0 + translateY 10 → none). */
const screenIn = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 10 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }] },
}).duration(280);

/** Content area below the app bar. Handles keyboard, pull-to-refresh and the entrance animation. */
export function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  padded = true,
  maxWidth,
  bottomInset = 0,
  contentStyle,
  testID,
}: ScreenProps) {
  const { theme } = useUnistyles();
  const inner = [
    padded && styles.padded,
    maxWidth ? styles.centered(maxWidth) : null,
    contentStyle,
  ];
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      testID={testID}
    >
      <Animated.View entering={screenIn} style={styles.root}>
        {scroll ? (
          <ScrollView
            style={styles.root}
            contentContainerStyle={[
              inner,
              { paddingBottom: theme.layout.contentBottom + bottomInset },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={theme.colors.text.secondary}
                  colors={[theme.colors.brand.default]}
                  progressBackgroundColor={theme.colors.surface[1]}
                />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.root, inner]}>{children}</View>
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  root: { flex: 1, backgroundColor: theme.colors.bg.app },
  padded: {
    paddingTop: theme.layout.contentTop,
    paddingLeft: theme.layout.contentHorizontal + rt.insets.left,
    paddingRight: theme.layout.contentHorizontal + rt.insets.right,
  },
  centered: (maxWidth: number) => ({ width: '100%', maxWidth, alignSelf: 'center' }),
}));
