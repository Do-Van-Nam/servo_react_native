import { useCallback, useEffect, useRef, useState } from 'react';

import { useInfra, useUseCases } from '@/composition';

export interface SignOut {
  signOut(): Promise<void>;
  signingOut: boolean;
}

/**
 * Ends the session through the auth use case. Session listeners registered in core then clear
 * the query cache, release the push token and wipe user-scoped storage; the route guard leaves
 * the signed-in screens. Repeated presses while it runs are ignored.
 */
export const useSignOut = (): SignOut => {
  const { auth } = useUseCases();
  const { analytics } = useInfra();
  const [signingOut, setSigningOut] = useState(false);
  const running = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setSigningOut(true);
    try {
      analytics.track('sign_out');
      await auth.signOut();
    } finally {
      running.current = false;
      if (mounted.current) setSigningOut(false);
    }
  }, [analytics, auth]);

  return { signOut, signingOut };
};
