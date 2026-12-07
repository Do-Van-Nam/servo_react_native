import { Redirect } from 'expo-router';
import { useEffect, useMemo } from 'react';

import { useSessionStatus, useSessionUser } from '@/core/auth';
import { PATHS, pendingRedirect, resolvePostSignIn, showNoAccess, toHref } from '@/core/navigation';

/**
 * `/` decides where a user lands: the login flow, or (once signed in) the deep link remembered
 * while signed out — if their role may open it — else the role's home.
 */
export default function Index() {
  const status = useSessionStatus();
  const user = useSessionUser();
  const target = useMemo(
    () => (user ? resolvePostSignIn(user.role, pendingRedirect.peek()) : null),
    [user],
  );

  useEffect(() => {
    if (!target) return;
    pendingRedirect.clear();
    if (target.denied) showNoAccess();
  }, [target]);

  if (status === 'restoring') return null;
  return <Redirect href={toHref(target?.path ?? PATHS.login)} />;
}
