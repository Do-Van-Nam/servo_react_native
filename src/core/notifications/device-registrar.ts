import { z } from 'zod';

import type { PushToken } from './platform';
import type { HttpClient } from '../network/http-client';

/** Tells the backend which device token belongs to the signed-in staff member. */
export interface DeviceRegistrar {
  register(token: PushToken, os: string): Promise<boolean>;
  unregister(token: string): Promise<boolean>;
}

const Ack = z.unknown();

export const createHttpDeviceRegistrar = (http: HttpClient): DeviceRegistrar => ({
  async register(token, os) {
    const res = await http.post(
      '/devices',
      { token: token.value, provider: token.provider, platform: os },
      { schema: Ack },
    );
    return res.ok;
  },
  async unregister(token) {
    const res = await http.delete(`/devices/${encodeURIComponent(token)}`, { schema: Ack });
    return res.ok;
  },
});
