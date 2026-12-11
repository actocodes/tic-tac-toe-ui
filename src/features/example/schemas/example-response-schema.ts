import { z } from "zod";

export const ExampleResponseSchema = z.object({
  userId: z.number().int().positive(),
  id: z.number().int().positive(),
  title: z.string().trim().min(1),
  completed: z.boolean(),
});
