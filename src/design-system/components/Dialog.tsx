import { Modal, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { Button } from './Button';
import { useOverlayStore, dialog } from './overlays';
import { Text } from './Text';

/** Global confirm dialog host. Use `await dialog.confirm({...})` from anywhere. */
export function DialogHost() {
  const current = useOverlayStore((s) => s.dialog);
  if (!current) return null;
  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={() => dialog.close(false)}
      statusBarTranslucent
    >
      <Animated.View entering={FadeIn.duration(150)} style={styles.overlay}>
        <Animated.View
          entering={ZoomIn.duration(200)}
          style={styles.card}
          accessibilityViewIsModal
          testID="dialog"
        >
          <Text variant="titleSm" accessibilityRole="header">
            {current.title}
          </Text>
          {current.message ? (
            <Text variant="bodySm" tone="secondary">
              {current.message}
            </Text>
          ) : null}
          <View style={styles.actions}>
            {current.cancelLabel ? (
              <Button
                label={current.cancelLabel}
                variant="outline"
                flex={1}
                onPress={() => dialog.close(false)}
                testID="dialog-cancel"
              />
            ) : null}
            <Button
              label={current.confirmLabel}
              variant={current.destructive ? 'danger' : 'primary'}
              flex={1}
              onPress={() => dialog.close(true)}
              testID="dialog-confirm"
            />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create((theme) => ({
  overlay: {
    flex: 1,
    backgroundColor: theme.colors.bg.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.space[28],
  },
  card: {
    width: '100%',
    maxWidth: theme.layout.maxContentForm,
    backgroundColor: theme.colors.surface[1],
    borderRadius: theme.radius.cardLg,
    padding: theme.space[22],
    gap: theme.space[10],
  },
  actions: { flexDirection: 'row', gap: theme.space[10], marginTop: theme.space[8] },
}));
