/** Shape of semantic color tokens. Every theme provides all of them. */
export interface ToneColors {
  /** Text / icon / dot color. */
  readonly fg: string;
  /** Text on a solid `fg` background (buttons). */
  readonly on: string;
  /** Tinted surface (table tile). */
  readonly bg: string;
  readonly border: string;
  /** Pill chip background. */
  readonly chip: string;
}

export interface RoleColors {
  readonly tile: string;
  readonly chipBg: string;
  readonly chipFg: string;
  readonly avatar: string;
}

export interface SemanticColors {
  readonly bg: {
    readonly app: string;
    readonly page: string;
    readonly sidebar: string;
    readonly overlay: string;
  };
  readonly surface: { readonly 1: string; readonly 2: string; readonly 3: string };
  readonly border: {
    readonly subtle: string;
    readonly default: string;
    readonly strong: string;
    readonly input: string;
  };
  readonly text: {
    readonly primary: string;
    readonly secondary: string;
    readonly tertiary: string;
    readonly inverse: string;
    readonly onBrand: string;
    readonly onBrandMuted: string;
    readonly link: string;
    /** Label on the light avatar / badge palette (dark in every theme). */
    readonly onLight: string;
  };
  readonly brand: {
    readonly default: string;
    readonly strong: string;
    readonly soft: string;
    readonly onSoft: string;
    readonly light: string;
  };
  readonly action: {
    readonly primaryBg: string;
    readonly primaryFg: string;
    readonly disabledBg: string;
    readonly disabledFg: string;
  };
  readonly status: {
    readonly success: ToneColors;
    readonly warning: ToneColors;
    readonly attention: ToneColors;
    readonly danger: ToneColors;
    readonly neutral: ToneColors;
  };
  readonly note: { readonly bg: string; readonly fg: string };
  readonly role: {
    readonly waiter: RoleColors;
    readonly chef: RoleColors;
    readonly manager: RoleColors;
  };
  readonly toast: { readonly bg: string; readonly border: string; readonly errorBg: string };
  readonly gradient: { readonly loginFrom: string; readonly loginTo: string };
  readonly pressedOverlay: string;
  readonly statusBar: 'light' | 'dark';
}
