import { create } from 'zustand';

import type { SessionUser } from './session-user';

export type SessionStatus = 'restoring' | 'signedOut' | 'signedIn';

interface SessionState {
  status: SessionStatus;
  user: SessionUser | null;
}

/** Reactive session state for routing guards and UI. Tokens never live here (SecureStore only). */
export const useSessionStore = create<SessionState>(() => ({ status: 'restoring', user: null }));

export const sessionActions = {
  signedIn: (user: SessionUser) => useSessionStore.setState({ status: 'signedIn', user }),
  signedOut: () => useSessionStore.setState({ status: 'signedOut', user: null }),
};

export const useSessionUser = () => useSessionStore((s) => s.user);
export const useSessionStatus = () => useSessionStore((s) => s.status);
