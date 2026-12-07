/** App-wide tunables. Business numbers that may come from the backend later live here as defaults. */
export const CONSTANTS = {
  /** VAT applied to bills (design: 8%). */
  VAT_RATE: 0.08,
  /** Kitchen ticket turns "late" after this many minutes (overridable via GET /settings/kitchen). */
  DEFAULT_LATE_THRESHOLD_MINUTES: 15,
  /** Refresh cadence for live lists (orders, kitchen queue) while the screen is focused. */
  LIVE_REFETCH_MS: 10_000,
  /** Toast auto-dismiss (design: 3.4s). */
  TOAST_DURATION_MS: 3_400,
  /** Undo window for destructive manager actions. */
  UNDO_WINDOW_MS: 10_000,
  /** Delay before submitting a complete PIN (design: 160ms). */
  PIN_SUBMIT_DELAY_MS: 160,
  PIN_LENGTH: 4,
  /** Width (dp) from which the tablet layout (sidebar) is used. */
  TABLET_MIN_WIDTH: 768,
  /** Persisted query cache max age. */
  QUERY_CACHE_MAX_AGE_MS: 24 * 60 * 60 * 1000,
  HTTP_MAX_RETRIES: 2,
} as const;
