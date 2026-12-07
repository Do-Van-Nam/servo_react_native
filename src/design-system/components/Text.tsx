import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { fontWeight, type FontWeightToken, type TypographyVariant } from '../tokens/typography';

import type { SemanticColors } from '../theme/semantic';

export type TextTone = keyof SemanticColors['text'];

export interface TextProps extends RNTextProps {
  variant?: TypographyVariant;
  tone?: TextTone;
  /** Explicit color from the theme (e.g. a status color). Takes precedence over `tone`. */
  color?: string;
  weight?: FontWeightToken;
  align?: 'auto' | 'left' | 'center' | 'right';
}

export function Text({
  variant = 'body',
  tone = 'primary',
  color,
  weight,
  align,
  style,
  maxFontSizeMultiplier = 1.3,
  ...rest
}: TextProps) {
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        styles.text(variant, tone),
        color ? { color } : null,
        weight ? { fontWeight: fontWeight[weight] } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  text: (variant: TypographyVariant, tone: TextTone) => ({
    ...theme.typography[variant],
    color: theme.colors.text[tone],
  }),
}));
