import { z } from "zod";

export const onlineCountSchema = z.object({ count: z.number().int().nonnegative() });
