import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable as RNPressable,
  ScrollView,
  View,
} from 'react-native';
import Animated, { Easing, FadeIn, SlideInDown } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Text } from './Text';

import type { ReactNode } from 'react';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** Sticky footer (actions) under the scrollable body. */
  footer?: ReactNode;
  /** Max sheet width on tablets (form sheets: 520). */
  maxWidth?: number;
  closeLabel?: string;
  testID?: string;
}

/**
 * Modal bottom sheet: overlay 60% black (tap to close), radius 28 top, grabber 40×4,
 * max height 82%, `svSheet` entrance (300ms, cubic-bezier(.2,.8,.2,1)). Keyboard aware.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth,
  closeLabel = 'Close',
  testID,
}: BottomSheetProps) {
  const { theme } = useUnistyles();
  const [x1, y1, x2, y2] = theme.motion.easing.emphasized;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
          <RNPressable
            style={styles.flex}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
            testID={testID ? `${testID}-overlay` : undefined}
          />
        </Animated.View>
        <Animated.View
          entering={SlideInDown.duration(theme.motion.duration.sheetIn).easing(
            Easing.bezier(x1, y1, x2, y2),
          )}
          style={[styles.sheet, maxWidth ? { maxWidth } : null]}
          accessibilityViewIsModal
          testID={testID}
        >
          <View style={styles.grabber} />
          {title ? (
            <View style={styles.header}>
              <Text variant="titleXl" accessibilityRole="header">
                {title}
              </Text>
              {subtitle ? (
                <Text variant="bodySm" tone="secondary">
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  flex: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.colors.bg.overlay },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignSelf: 'center',
    marginHorizontal: 'auto',
    width: '100%',
    maxHeight: '82%',
    backgroundColor: theme.colors.surface[1],
    borderTopLeftRadius: theme.radius.sheet,
    borderTopRightRadius: theme.radius.sheet,
    paddingTop: theme.space[10],
    paddingBottom: Math.max(theme.space[18], rt.insets.bottom),
  },
  grabber: {
    alignSelf: 'center',
    width: theme.size.grabberWidth,
    height: theme.size.grabberHeight,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.border.strong,
    marginBottom: theme.space[14],
  },
  header: {
    paddingHorizontal: theme.space[20],
    gap: theme.space[4],
    marginBottom: theme.space[14],
  },
  body: { flexGrow: 0 },
  bodyContent: {
    paddingHorizontal: theme.space[20],
    gap: theme.space[12],
    paddingBottom: theme.space[8],
  },
  footer: { paddingHorizontal: theme.space[20], paddingTop: theme.space[12], gap: theme.space[12] },
}));
