/** Spacing scale (dp). Keys are the pixel value so the scale reads like the design. */
export const space = {
  0: 0,
  2: 2,
  3: 3,
  4: 4,
  6: 6,
  8: 8,
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  18: 18,
  20: 20,
  22: 22,
  24: 24,
  26: 26,
  28: 28,
  36: 36,
} as const;
export type SpaceToken = keyof typeof space;

/** Screen content padding (design: 16 top × 18 horizontal, 22 bottom). */
export const layout = {
  contentTop: 16,
  contentHorizontal: 18,
  contentBottom: 22,
  sidebarWidth: 216,
  maxContentNarrow: 360,
  maxContentForm: 420,
  maxContentMedium: 520,
  maxContentWide: 560,
  /** Distance of the global toast from the bottom edge (design: 112 phone / 24 tablet). */
  toastOffsetPhone: 112,
  toastOffsetTablet: 24,
  /** Floating cart bar inset from the content edges (design: 14). */
  floatingInset: 14,
} as const;
