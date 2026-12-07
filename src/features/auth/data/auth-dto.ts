import { type z } from 'zod';

import { SessionUserSchema, TokenPairSchema } from '@/core/auth';

/** POST /auth/pin-login response: tokens plus the staff member (already in SessionUser shape). */
export const PinLoginResponseSchema = TokenPairSchema.extend({ user: SessionUserSchema });
export type PinLoginResponse = z.infer<typeof PinLoginResponseSchema>;
