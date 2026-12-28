import { z } from 'zod';

export const createUrlSchema = z.object({
  longUrl: z.string().trim().pipe(z.url({ protocol: /^https?$/ }).max(2048)),
  expiresAt: z.iso.datetime().optional(),
});
