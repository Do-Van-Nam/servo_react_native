/** Whole minutes elapsed between an ISO timestamp and `now` (never negative). */
export const minutesSince = (iso: string, now: number = Date.now()): number => {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((now - t) / 60_000));
};

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** Exponential backoff with full jitter, capped. attempt starts at 0. */
export const backoffDelay = (
  attempt: number,
  baseMs = 300,
  maxMs = 5_000,
  random: () => number = Math.random,
): number => Math.round(random() * Math.min(maxMs, baseMs * 2 ** attempt));
