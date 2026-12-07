import { palette as p, withAlpha } from '../tokens/palette';

import type { SemanticColors } from './semantic';

/**
 * Light theme — derived (the design is dark-only, see DESIGN_ANALYSIS G1).
 * Same hues; tinted surfaces and darker status inks to keep WCAG AA contrast on white.
 */
export const lightColors: SemanticColors = {
  bg: { app: p.gray[50], page: p.gray[50], sidebar: p.white, overlay: withAlpha(p.black, 0.4) },
  surface: { 1: p.white, 2: p.gray[100], 3: p.gray[200] },
  border: { subtle: p.gray[150], default: p.gray[150], strong: p.gray[300], input: p.gray[200] },
  text: {
    primary: p.black,
    secondary: p.gray[600],
    tertiary: p.gray[450],
    inverse: p.white,
    onBrand: p.white,
    onBrandMuted: p.brand[100],
    link: p.brand[600],
    onLight: p.black,
  },
  brand: {
    default: p.brand[600],
    strong: p.brand[500],
    soft: p.brand[50],
    onSoft: p.brand[600],
    light: p.brand[300],
  },
  action: {
    primaryBg: p.brand[600],
    primaryFg: p.white,
    disabledBg: p.gray[200],
    disabledFg: p.gray[450],
  },
  status: {
    success: {
      fg: p.green[600],
      on: p.white,
      bg: p.green[50],
      border: p.green[200],
      chip: p.green[100],
    },
    warning: {
      fg: p.orange[700],
      on: p.white,
      bg: p.orange[50],
      border: p.orange[200],
      chip: p.orange[100],
    },
    attention: {
      fg: p.pink[700],
      on: p.white,
      bg: p.pink[50],
      border: p.pink[200],
      chip: p.pink[100],
    },
    danger: { fg: p.red[700], on: p.white, bg: p.red[50], border: p.red[50], chip: p.red[50] },
    neutral: { fg: p.gray[600], on: p.white, bg: p.white, border: p.gray[150], chip: p.gray[100] },
  },
  note: { bg: p.gold[50], fg: p.gold[700] },
  role: {
    waiter: { tile: p.brand[600], chipBg: p.brand[50], chipFg: p.brand[600], avatar: p.brand[300] },
    chef: { tile: p.gold[700], chipBg: p.gold[50], chipFg: p.gold[700], avatar: p.gold[400] },
    manager: {
      tile: p.violet[700],
      chipBg: p.violet[50],
      chipFg: p.violet[700],
      avatar: p.violet[300],
    },
  },
  toast: { bg: p.white, border: p.green[500], errorBg: p.red[50] },
  gradient: { loginFrom: p.brand[50], loginTo: p.gray[50] },
  pressedOverlay: withAlpha(p.black, 0.06),
  statusBar: 'dark',
};
