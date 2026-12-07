import { router, useRootNavigationState, type Href } from 'expo-router';
import { useEffect } from 'react';

import { toast } from '@/design-system';

import { useSessionStore } from '../auth/session-store';
import { i18n } from '../i18n/language-store';
import { appStorage } from '../storage';
import { createPendingRedirect } from './pending-redirect';
import { resolveIncomingPath, type SessionSnapshot } from './resolve';

export const pendingRedirect = createPendingRedirect(appStorage);

type Action = { type: 'navigate' | 'replace'; path: string };
let ready = false;
const queue: Action[] = [];

/** Paths come from PATHS builders / validated payloads; typed routes cannot see runtime strings. */
export const toHref = (path: string): Href => path as Href;

const run = ({ type, path }: Action) => {
  const href = toHref(path);
  if (type === 'replace') router.replace(href);
  else router.navigate(href);
};

const sessionSnapshot = (): SessionSnapshot => {
  const { status, user } = useSessionStore.getState();
  return { status, role: user?.role ?? null };
};

export const showNoAccess = () => toast.error(i18n.t('noAccess', { ns: 'common' }));

/**
 * Navigation callable outside React (notification handlers, interceptors). Calls made before the
 * root navigator is mounted are queued and replayed once it is.
 */
export const navigation = {
  navigate(path: string) {
    if (ready) run({ type: 'navigate', path });
    else queue.push({ type: 'navigate', path });
  },
  replace(path: string) {
    if (ready) run({ type: 'replace', path });
    else queue.push({ type: 'replace', path });
  },
  /** Opens a deep-link / notification target, respecting session and role. */
  open(path: string) {
    const decision = resolveIncomingPath(path, sessionSnapshot());
    if (decision.kind === 'defer') {
      pendingRedirect.save(decision.path);
      return;
    }
    if (decision.kind === 'denied') showNoAccess();
    this.navigate(decision.path);
  },
};

/** Mount once in the root layout: flushes queued navigation when the navigator is ready. */
export const useNavigationReady = (): void => {
  const key = useRootNavigationState()?.key;
  useEffect(() => {
    if (!key || ready) return;
    ready = true;
    queue.splice(0).forEach(run);
  }, [key]);
};
