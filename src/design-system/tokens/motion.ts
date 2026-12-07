/** Durations (ms) and cubic-bezier control points from the design's CSS animations. */
export const motion = {
  duration: {
    screenIn: 280,
    toastIn: 320,
    sheetIn: 300,
    progress: 400,
    pulse: 1800,
    press: 120,
    /** Toast auto-dismiss (design: 3.4s). */
    toastVisible: 3400,
  },
  easing: {
    /** cubic-bezier(.2,.8,.2,1) — toast & sheet. */
    emphasized: [0.2, 0.8, 0.2, 1] as const,
    /** CSS `ease`. */
    standard: [0.25, 0.1, 0.25, 1] as const,
  },
  distance: {
    screenIn: 10,
    toastIn: 24,
    toastScale: 0.96,
    pulseRing: 8,
  },
} as const;
