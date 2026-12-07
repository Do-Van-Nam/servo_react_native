import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Button, Text } from '@/design-system';

import type { ReactNode } from 'react';

export interface FormSheetProps {
  title: string;
  /** Form fields, stacked with the design's 14 dp gap. */
  children: ReactNode;
  onCancel: () => void;
  onSave: () => void;
  saving?: boolean;
  /** Save stays disabled until the form changed (and while saving). */
  canSave?: boolean;
  saveLabel?: string;
  testID?: string;
}

/**
 * Body of a manager form sheet (M5, route with `presentation: 'formSheet'`): title 22/700,
 * fields, then Cancel (1) / Save (2) pills. Padding 22×20×24 as in the design; the native sheet
 * draws the grabber and the 28 dp top corners.
 */
export function FormSheet({
  title,
  children,
  onCancel,
  onSave,
  saving = false,
  canSave = true,
  saveLabel,
  testID,
}: FormSheetProps) {
  const { t } = useTranslation();
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      testID={testID}
    >
      <Text variant="titleLg" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.fields}>{children}</View>
      <View style={styles.footer}>
        <View style={styles.cancel}>
          <Button
            label={t('cancel')}
            variant="outline"
            size="lg"
            fullWidth
            onPress={onCancel}
            disabled={saving}
          />
        </View>
        <View style={styles.save}>
          <Button
            label={saveLabel ?? t('save')}
            variant="primary"
            size="lg"
            fullWidth
            onPress={onSave}
            loading={saving}
            disabled={!canSave || saving}
            testID="form-save"
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    paddingTop: theme.space[22],
    paddingHorizontal: theme.space[20],
    paddingBottom: theme.space[24] + rt.insets.bottom,
  },
  title: { marginBottom: theme.space[18] },
  fields: { gap: theme.space[14] },
  footer: { flexDirection: 'row', gap: theme.space[10], marginTop: theme.space[22] },
  cancel: { flex: 1 },
  save: { flex: 2 },
}));
