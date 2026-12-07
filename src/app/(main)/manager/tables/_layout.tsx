import { Stack } from 'expo-router';
import { useUnistyles } from 'react-native-unistyles';

export default function TablesStackLayout() {
  const { theme } = useUnistyles();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.bg.app } }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="form"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: true,
          sheetCornerRadius: theme.radius.sheet,
          contentStyle: { backgroundColor: theme.colors.surface[1] },
        }}
      />
    </Stack>
  );
}
