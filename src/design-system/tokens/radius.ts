export const radius = {
  pill: 999,
  sheet: 28,
  cardLg: 22,
  xl: 20,
  lg: 18,
  md: 16,
  sm: 14,
  xs: 8,
  bar: 4,
} as const;
export type RadiusToken = keyof typeof radius;
