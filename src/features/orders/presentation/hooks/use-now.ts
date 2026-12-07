import { useEffect, useState } from 'react';

const MINUTE_MS = 60_000;

/** Current time, refreshed every `intervalMs` so "N phút" labels tick without refetching. */
export const useNow = (intervalMs: number = MINUTE_MS): number => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
};
