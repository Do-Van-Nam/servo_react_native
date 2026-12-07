import { z } from 'zod';

/**
 * An OTA update is mandatory when it was published with FORCE_UPDATE=true, which app.config.ts
 * writes to `extra.forceUpdate` in the update manifest. Defensive parsing: anything unexpected
 * means "not forced".
 */
const ManifestSchema = z.object({
  extra: z.object({
    expoClient: z.object({
      extra: z.object({ forceUpdate: z.boolean().optional() }).optional(),
    }),
  }),
});

export const isForcedUpdate = (manifest: unknown): boolean => {
  const parsed = ManifestSchema.safeParse(manifest);
  return parsed.success && parsed.data.extra.expoClient.extra?.forceUpdate === true;
};
