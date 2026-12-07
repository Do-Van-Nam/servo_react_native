import { Link } from 'expo-router';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Text } from '@/design-system';

export default function Index() {
  return (
    <View style={styles.root}>
      <Text variant="display">Servo</Text>
      <Link href="/_dev/design-system">
        <Text tone="link">Design system</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space[12],
    backgroundColor: theme.colors.bg.app,
  },
}));
