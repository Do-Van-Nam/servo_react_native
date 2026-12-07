import { palette as p, withAlpha } from '../tokens/palette';

import type { SemanticColors } from './semantic';

/** Dark theme = the design as delivered. */
export const darkColors: SemanticColors = {
  bg: { app: p.black, page: p.gray[950], sidebar: p.gray[925], overlay: withAlpha(p.black, 0.6) },
  surface: { 1: p.gray[900], 2: p.gray[800], 3: p.gray[750] },
  border: { subtle: p.gray[900], default: p.gray[800], strong: p.gray[700], input: p.gray[750] },
  text: {
    primary: p.white,
    secondary: p.gray[400],
    tertiary: p.gray[500],
    inverse: p.black,
    onBrand: p.white,
    onBrandMuted: p.brand[100],
    link: p.brand[300],
    onLight: p.black,
  },
  brand: {
    default: p.brand[600],
    strong: p.brand[500],
    soft: p.brand[900],
    onSoft: p.brand[200],
    light: p.brand[300],
  },
  action: {
    primaryBg: p.white,
    primaryFg: p.black,
    disabledBg: p.gray[650],
    disabledFg: p.gray[450],
  },
  status: {
    success: {
      fg: p.green[500],
      on: p.green[950],
      bg: p.green[900],
      border: p.green[800],
      chip: p.green[850],
    },
    warning: {
      fg: p.orange[500],
      on: p.orange[950],
      bg: p.orange[950],
      border: p.orange[800],
      chip: p.orange[900],
    },
    attention: {
      fg: p.pink[500],
      on: p.pink[950],
      bg: p.pink[950],
      border: p.pink[800],
      chip: p.pink[900],
    },
    danger: { fg: p.red[500], on: p.red.ink, bg: p.red[900], border: p.red[900], chip: p.red[900] },
    neutral: {
      fg: p.gray[400],
      on: p.black,
      bg: p.gray[900],
      border: p.gray[800],
      chip: p.gray[800],
    },
  },
  note: { bg: p.gold[700], fg: p.white },
  role: {
    waiter: {
      tile: p.brand[600],
      chipBg: p.brand[900],
      chipFg: p.brand[200],
      avatar: p.brand[300],
    },
    chef: { tile: p.gold[700], chipBg: p.gold[900], chipFg: p.gold[300], avatar: p.gold[400] },
    manager: {
      tile: p.violet[700],
      chipBg: p.violet[900],
      chipFg: p.violet[200],
      avatar: p.violet[300],
    },
  },
  toast: { bg: p.green.toast, border: p.green[500], errorBg: p.red[900] },
  gradient: { loginFrom: p.brand[900], loginTo: p.black },
  pressedOverlay: withAlpha(p.white, 0.08),
  statusBar: 'light',
};
