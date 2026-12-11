import { useSessionStore } from '@/core/auth';
import { env } from '@/core/config';
import {
  normalizeIncomingPath,
  pendingRedirect,
  resolveIncomingPath,
  showNoAccess,
} from '@/core/navigation';

/**
 * Every deep link / universal link passes through here before routing.
 * - no session yet → remember it (the auth guard shows login, `/` follows it after sign-in)
 * - wrong role → role home + "no access" toast
 */
export function redirectSystemPath({ path }: { path: string | null; initial: boolean }): string {
  if (!path) return '/';
  // The dev client launches with exp+<scheme>://expo-development-client/?url=<metro>: not an app route.
  if (path.includes('expo-development-client')) return '/';
  const target = normalizeIncomingPath(path, env.UNIVERSAL_LINK_DOMAIN);
  const { status, user } = useSessionStore.getState();
  const decision = resolveIncomingPath(target, { status, role: user?.role ?? null });
  if (decision.kind === 'defer') pendingRedirect.save(decision.path);
  if (decision.kind === 'denied') showNoAccess();
  return decision.path;
}
