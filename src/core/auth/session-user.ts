import { z } from 'zod';

import { ROLES } from '../types/role';
import { SHIFTS } from '../types/shift';

/** Signed-in staff member, persisted with the tokens so the app can restore a session offline. */
export const SessionUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(ROLES),
  shift: z.enum(SHIFTS),
  /** Working hours label, e.g. "14:00–22:00". */
  shiftHours: z.string(),
});
export type SessionUser = z.infer<typeof SessionUserSchema>;

export const TokenPairSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});
export type TokenPair = z.infer<typeof TokenPairSchema>;
