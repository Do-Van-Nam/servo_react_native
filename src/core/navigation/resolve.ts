import { canAccess, homeFor, needsSession, PATHS } from './paths';

import type { Role } from '../types/role';

export interface SessionSnapshot {
  status: 'restoring' | 'signedIn' | 'signedOut';
  role: Role | null;
}

export type IncomingDecision =
  /** Navigate there now. */
  | { kind: 'go'; path: string }
  /** No session (yet): remember the path, let the auth guard show login. */
  | { kind: 'defer'; path: string }
  /** Signed in with a role that may not open it: go home and explain. */
  | { kind: 'denied'; path: string };

/** Decides what to do with a deep link / notification target given the current session. */
export const resolveIncomingPath = (path: string, session: SessionSnapshot): IncomingDecision => {
  if (!needsSession(path)) return { kind: 'go', path };
  if (session.status !== 'signedIn' || !session.role) return { kind: 'defer', path };
  if (!canAccess(path, session.role)) return { kind: 'denied', path: homeFor(session.role) };
  return { kind: 'go', path };
};

/** Where to land right after sign-in, honouring a remembered deep link when the role allows it. */
export const resolvePostSignIn = (
  role: Role,
  pending: string | null,
): { path: string; denied: boolean } => {
  if (!pending || pending === PATHS.root) return { path: homeFor(role), denied: false };
  if (!canAccess(pending, role)) return { path: homeFor(role), denied: true };
  return { path: pending, denied: false };
};
