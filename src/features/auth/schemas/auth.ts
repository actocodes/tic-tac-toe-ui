import { z } from "zod";

export const identitySchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  isGuest: z.boolean(),
});

export const sessionSchema = z.object({
  identity: identitySchema,
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
