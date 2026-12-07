import { Switch } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

export interface ToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
  testID?: string;
}

/** On/off switch (settings rows). Track uses the success tone, as iOS does. */
export function Toggle({ value, onChange, disabled, accessibilityLabel, testID }: ToggleProps) {
  const { theme } = useUnistyles();
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      trackColor={{ false: theme.colors.surface[3], true: theme.colors.status.success.fg }}
      thumbColor={theme.colors.text.primary}
      ios_backgroundColor={theme.colors.surface[3]}
      testID={testID}
    />
  );
}
