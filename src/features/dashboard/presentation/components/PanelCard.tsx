import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Card, Text } from '@/design-system';

import type { ReactNode } from 'react';

interface PanelCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  testID?: string;
}

/** Dashboard panel (chart, table status): radius 22, padding 18, 16/700 title + 12 caption. */
export function PanelCard({ title, subtitle, children, testID }: PanelCardProps) {
  return (
    <Card radius="cardLg" padding={18} style={styles.card} testID={testID}>
      <Text variant="bodyLg" weight="bold" accessibilityRole="header">
        {title}
      </Text>
      <Text variant="caption" tone="tertiary" style={styles.subtitle}>
        {subtitle}
      </Text>
      <View>{children}</View>
    </Card>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: { flexGrow: 1 },
  subtitle: { marginBottom: theme.space[16] },
}));
