import type { ViewStyle } from 'react-native';

type Shadow = Pick<ViewStyle, 'boxShadow'>;

/** CSS-like box shadows (supported by RN New Architecture on both platforms). */
export const shadow = {
  none: { boxShadow: [] },
  floating: { boxShadow: '0px 16px 40px rgba(0, 0, 0, 0.55)' },
  toast: { boxShadow: '0px 18px 40px rgba(0, 0, 0, 0.6)' },
  card: { boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.08)' },
} as const satisfies Record<string, Shadow>;
export type ShadowToken = keyof typeof shadow;
