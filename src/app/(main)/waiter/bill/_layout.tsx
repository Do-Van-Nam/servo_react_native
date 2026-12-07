import { Stack } from 'expo-router';
import { useUnistyles } from 'react-native-unistyles';

export default function BillStackLayout() {
  const { theme } = useUnistyles();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.bg.app } }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="receipt/[paymentId]" />
    </Stack>
  );
}
