import { z } from 'zod';

/**
 * Runtime environment, validated once at startup. EXPO_PUBLIC_* variables are inlined
 * by Metro, so each one must be referenced literally (no dynamic process.env[key]).
 */
const booleanString = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((v) => v === 'true' || v === '1');

const EnvSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']),
  API_URL: z.url(),
  API_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
  USE_MOCK_API: booleanString,
  SENTRY_DSN: z
    .union([z.url(), z.literal('')])
    .optional()
    .transform((v) => v || undefined),
  UNIVERSAL_LINK_DOMAIN: z.string().min(1).default('app.example.com'),
});

export type Env = z.infer<typeof EnvSchema>;

export const parseEnv = (raw: Record<string, string | undefined>): Env => {
  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration — ${issues}. See .env.example.`);
  }
  return parsed.data;
};

export const env: Env = parseEnv({
  APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
  API_URL: process.env.EXPO_PUBLIC_API_URL,
  API_TIMEOUT_MS: process.env.EXPO_PUBLIC_API_TIMEOUT_MS,
  USE_MOCK_API: process.env.EXPO_PUBLIC_USE_MOCK_API,
  SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN,
  UNIVERSAL_LINK_DOMAIN: process.env.EXPO_PUBLIC_UNIVERSAL_LINK_DOMAIN,
});

export const isDev = env.APP_ENV === 'development';
export const isProd = env.APP_ENV === 'production';
