import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

/** True when the device has a usable connection. Unknown reachability counts as online. */
export const useIsOnline = (): boolean => {
  const [online, setOnline] = useState(true);
  useEffect(
    () =>
      NetInfo.addEventListener((s) => {
        setOnline(Boolean(s.isConnected) && s.isInternetReachable !== false);
      }),
    [],
  );
  return online;
};
