import { useIsFocused } from 'expo-router';

import { CONSTANTS } from '../config/constants';

/**
 * Refetch interval for "live" screens (orders, kitchen queue) while they are focused.
 * Push notifications invalidate the same queries for instant updates; replace this with a
 * WebSocket subscription when the backend offers one (see docs/DECISIONS.md D12).
 */
export const useLiveRefetchInterval = (): number | false => {
  const focused = useIsFocused();
  return focused ? CONSTANTS.LIVE_REFETCH_MS : false;
};
