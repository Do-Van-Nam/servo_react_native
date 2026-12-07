import { StyleSheet } from 'react-native-unistyles';

import { Card } from './Card';
import { Text } from './Text';

export interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  deltaColor?: string;
  testID?: string;
}

/** Dashboard stat: uppercase label, 28/800 value, colored delta line. */
export function StatCard({ label, value, delta, deltaColor, testID }: StatCardProps) {
  return (
    <Card
      radius="xl"
      padding={16}
      style={styles.card}
      testID={testID}
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text variant="label" tone="secondary" numberOfLines={1}>
        {label}
      </Text>
      <Text variant="numberXl" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {delta ? (
        <Text
          variant="caption"
          weight="semibold"
          color={deltaColor}
          tone="secondary"
          numberOfLines={1}
        >
          {delta}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: { gap: theme.space[6], flexGrow: 1, flexBasis: 200 },
}));
