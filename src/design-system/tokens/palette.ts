/**
 * Primitive palette — raw values extracted from the design (docs/DESIGN_ANALYSIS.md §3.1).
 * Components never use these directly; they go through semantic tokens (theme.colors).
 */
export const palette = {
  black: '#000000',
  white: '#FFFFFF',
  gray: {
    950: '#08080A',
    925: '#0E0E10',
    900: '#1C1C1E',
    800: '#2C2C2E',
    750: '#3A3A3C',
    700: '#48484A',
    650: '#5A5A5C',
    500: '#636366',
    450: '#8E8E93',
    400: '#98989F',
    // Light theme neutrals (derived, see DESIGN_ANALYSIS §3.3).
    300: '#C7C7CC',
    200: '#DCDCE2',
    150: '#E5E5EA',
    100: '#E9E9EE',
    50: '#F2F2F7',
    600: '#5F5F66',
  },
  brand: {
    900: '#232A5C',
    600: '#3D4A99',
    500: '#4A58B5',
    300: '#8FA3F3',
    200: '#B3C0FF',
    100: '#C9CFF3',
    50: '#E8EBFB',
  },
  green: {
    500: '#34C759',
    600: '#1E7A36',
    950: '#08240F',
    900: '#0F2417',
    850: '#12301D',
    800: '#1E5232',
    toast: '#0E2416',
    50: '#E6F7EA',
    100: '#D3F2DA',
    200: '#A8DDB6',
  },
  orange: {
    500: '#FF9F0A',
    700: '#A05F00',
    950: '#2A1E05',
    900: '#33240A',
    800: '#5C4310',
    50: '#FFF4E0',
    100: '#FFE8C2',
    200: '#F5CB85',
  },
  pink: {
    500: '#FF4D8D',
    700: '#B8195A',
    950: '#2A0F1B',
    900: '#331222',
    800: '#5C2440',
    50: '#FDE8F0',
    100: '#FAD3E2',
    200: '#F0A3C2',
  },
  red: {
    500: '#FF6259',
    700: '#C4231B',
    900: '#3A2020',
    ink: '#1A1A1A',
    50: '#FDE9E8',
  },
  gold: {
    700: '#8A6D00',
    900: '#332800',
    400: '#E5C15A',
    300: '#F0D264',
    50: '#FBF1D0',
  },
  violet: {
    700: '#5B4B9E',
    900: '#2A2352',
    300: '#B0A2F0',
    200: '#C4B8FF',
    50: '#EEEAFE',
  },
} as const;

export const withAlpha = (hex: string, alpha: number): string => {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
};
