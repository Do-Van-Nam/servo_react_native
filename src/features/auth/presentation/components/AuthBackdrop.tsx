import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { motion } from '@/design-system';
import { LanguageSwitch } from '@/shared';

import type { ReactNode } from 'react';

interface AuthBackdropProps {
  children: ReactNode;
  /** Max content width: 520 for the role list, 360 for the PIN pad (design). */
  maxWidth: number;
  testID?: string;
}

/**
 * Login background (A1/A2): radial glow from the top
 * (`radial-gradient(120% 80% at 50% 0%, from 0%, to 70%)`), the VI/EN switch pinned top-right,
 * vertically centered content.
 */
export function AuthBackdrop({ children, maxWidth, testID }: AuthBackdropProps) {
  const { theme } = useUnistyles();
  const { loginFrom, loginTo } = theme.colors.gradient;
  return (
    <View
      style={[
        styles.root,
        { backgroundImage: `radial-gradient(120% 80% at 50% 0%, ${loginFrom} 0%, ${loginTo} 70%)` },
      ]}
      testID={testID}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <Animated.View
          entering={FadeIn.duration(motion.duration.screenIn)}
          style={styles.column(maxWidth)}
        >
          {children}
        </Animated.View>
      </ScrollView>
      <View style={styles.language}>
        <LanguageSwitch />
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  root: { flex: 1, backgroundColor: theme.colors.gradient.loginTo },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: theme.space[36] + rt.insets.top,
    paddingBottom: theme.space[36] + rt.insets.bottom,
    paddingHorizontal: theme.space[28],
  },
  column: (maxWidth: number) => ({ width: '100%', maxWidth, alignSelf: 'center' }),
  language: {
    position: 'absolute',
    top: theme.space[22] + rt.insets.top,
    right: theme.space[22] + rt.insets.right,
  },
}));
