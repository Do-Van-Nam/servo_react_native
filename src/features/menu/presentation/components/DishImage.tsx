import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Text } from '@/design-system';

export interface DishImageProps {
  imageUrl: string | null;
  /** Side length (dp): `size.dishImage` (56) on order cards, `size.dishImageLg` (60) on the menu. */
  size?: number;
}

/** Dish photo, or the design's grey "ẢNH" placeholder when there is none (G8). Decorative. */
export function DishImage({ imageUrl, size }: DishImageProps) {
  const { theme } = useUnistyles();
  const { t } = useTranslation();
  const side = size ?? theme.size.dishImage;
  const box = { width: side, height: side };
  if (imageUrl) {
    return (
      <Image
        source={imageUrl}
        style={[styles.box, box]}
        contentFit="cover"
        transition={theme.motion.duration.press}
        accessible={false}
      />
    );
  }
  return (
    <View
      style={[styles.box, styles.placeholder, box]}
      importantForAccessibility="no-hide-descendants"
    >
      <Text variant="nano" weight="bold" tone="secondary">
        {t('photo')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  box: { borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface[2] },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
}));
