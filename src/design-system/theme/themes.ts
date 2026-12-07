import { darkColors } from './colors.dark';
import { lightColors } from './colors.light';
import { motion } from '../tokens/motion';
import { radius } from '../tokens/radius';
import { shadow } from '../tokens/shadow';
import { size } from '../tokens/size';
import { layout, space } from '../tokens/spacing';
import { typography } from '../tokens/typography';
import { zIndex } from '../tokens/z-index';

import type { SemanticColors } from './semantic';

const build = (name: 'dark' | 'light', colors: SemanticColors) => ({
  name,
  colors,
  typography,
  space,
  layout,
  radius,
  shadow,
  motion,
  size,
  zIndex,
  /** Spacing helper: theme.gap(16) → 16 (keeps the scale explicit and typed). */
  gap: (v: keyof typeof space) => space[v],
});

export const darkTheme = build('dark', darkColors);
export const lightTheme = build('light', lightColors);

export type AppThemeShape = typeof darkTheme;

export const breakpoints = {
  xs: 0,
  sm: 390,
  md: 768,
  lg: 1024,
} as const;
