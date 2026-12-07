import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useInfra, useUseCases } from '@/composition';
import { CONSTANTS } from '@/core/config';
import type { AppError, Role } from '@/core/types';

import { appendDigit, isCompletePin } from '../../domain';

export type PinStatus = 'idle' | 'verifying' | 'invalid' | 'locked' | 'error';

export interface PinEntry {
  pin: string;
  status: PinStatus;
  /** Set when `status === 'error'` (network, server…). */
  error: AppError | null;
  /** Seconds left while `status === 'locked'`. */
  lockSecondsLeft: number;
  /** Increments on every failed attempt, so the screen can replay the shake. */
  failures: number;
  onDigit(digit: string): void;
  onDelete(): void;
}

/**
 * PIN screen state machine (A2): collects 4 digits, submits after a short delay (design: 160 ms),
 * then shows invalid / locked (with countdown) / error. The next key press after a failure starts
 * a fresh PIN. On success the session store flips and the route guard leaves this screen.
 */
export const usePinEntry = (role: Role): PinEntry => {
  const { auth } = useUseCases();
  const { analytics } = useInfra();
  const [pin, setPin] = useState('');
  const [status, setStatus] = useState<PinStatus>('idle');
  const [error, setError] = useState<AppError | null>(null);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const [failures, setFailures] = useState(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = useCallback(
    async (value: string) => {
      setStatus('verifying');
      const result = await auth.signInWithPin(role, value);
      if (!mounted.current) return;
      if (result.ok) {
        analytics.track('sign_in', { role });
        return;
      }
      const failure = result.error;
      analytics.track('sign_in_failed', { role, reason: failure.type });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setPin('');
      setFailures((n) => n + 1);
      if (failure.type === 'invalidPin') {
        setStatus('invalid');
      } else if (failure.type === 'locked') {
        setLockedUntil(Date.now() + failure.retryAfterSeconds * 1000);
        setLockSecondsLeft(failure.retryAfterSeconds);
        setStatus('locked');
      } else {
        setError(failure.error);
        setStatus('error');
      }
    },
    [analytics, auth, role],
  );

  // Submit a complete PIN after the design's short pause, so the last dot is seen filled.
  useEffect(() => {
    if (status !== 'idle' || !isCompletePin(pin)) return;
    const timer = setTimeout(() => void submit(pin), CONSTANTS.PIN_SUBMIT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pin, status, submit]);

  // Lock countdown.
  useEffect(() => {
    if (status !== 'locked') return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setLockSecondsLeft(left);
      if (left === 0) setStatus('idle');
    };
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil, status]);

  const busy = status === 'verifying' || status === 'locked';
  const failed = status === 'invalid' || status === 'error';

  const onDigit = useCallback(
    (digit: string) => {
      if (busy) return;
      if (failed) {
        setStatus('idle');
        setError(null);
        setPin(appendDigit('', digit));
        return;
      }
      setPin((p) => appendDigit(p, digit));
    },
    [busy, failed],
  );

  const onDelete = useCallback(() => {
    if (busy) return;
    if (failed) {
      setStatus('idle');
      setError(null);
    }
    setPin((p) => p.slice(0, -1));
  }, [busy, failed]);

  return { pin, status, error, lockSecondsLeft, failures, onDigit, onDelete };
};
