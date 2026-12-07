import { StyleSheet } from 'react-native-unistyles';

import { Card, Skeleton } from '@/design-system';

/** Loading stand-in shaped like a StatCard (label, 28 value, delta line). */
export function StatCardSkeleton() {
  return (
    <Card radius="xl" padding={16} style={styles.card}>
      <Skeleton width="60%" height={12} radius="bar" />
      <Skeleton width="80%" height={28} radius="xs" />
      <Skeleton width="50%" height={12} radius="bar" />
    </Card>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: { gap: theme.space[8] },
}));
