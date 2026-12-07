import type { TextStyle } from 'react-native';

/** Type scale from the design (system font: SF Pro / Roboto). Letter spacing in px. */
type TypeToken = Required<Pick<TextStyle, 'fontSize' | 'lineHeight' | 'fontWeight'>> &
  Pick<TextStyle, 'letterSpacing' | 'textTransform'>;

const ls = (fontSize: number, em: number) => Math.round(fontSize * em * 100) / 100;

export const typography = {
  display: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: ls(34, -0.02) },
  numberXl: { fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: ls(28, -0.01) },
  numberLg: { fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: ls(26, -0.01) },
  titleXl: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: ls(24, -0.01) },
  titleLg: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: ls(22, -0.01) },
  titleMd: { fontSize: 20, lineHeight: 25, fontWeight: '700', letterSpacing: ls(20, -0.01) },
  titleSm: { fontSize: 18, lineHeight: 23, fontWeight: '700' },
  amount: { fontSize: 17, lineHeight: 22, fontWeight: '800' },
  bodyLg: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  bodySm: { fontSize: 14, lineHeight: 19, fontWeight: '400' },
  label: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    letterSpacing: ls(13, 0.06),
    textTransform: 'uppercase',
  },
  /** Secondary lines under a title (role card description, list subtitles). */
  footnote: { fontSize: 13, lineHeight: 17, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '400' },
  nano: { fontSize: 10, lineHeight: 13, fontWeight: '600' },
} as const satisfies Record<string, TypeToken>;

export type TypographyVariant = keyof typeof typography;

export const fontWeight = {
  regular: '400',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;
export type FontWeightToken = keyof typeof fontWeight;
