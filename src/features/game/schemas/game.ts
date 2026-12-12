import { z } from "zod";

const mark = z.enum(["X", "O"]);
const score = z.object({
  player1: z.number().int().nonnegative(),
  player2: z.number().int().nonnegative(),
  draws: z.number().int().nonnegative(),
});
const matchup = z.object({
  matchupId: z.uuid(),
  score,
  version: z.number().int().nonnegative(),
});
const player = z.object({
  id: z.string().nullable().optional(),
  displayName: z.string().min(1),
  kind: z.enum(["user", "computer", "device"]),
});

export const gameSchema = z.object({
  gameId: z.uuid(),
  mode: z.enum(["same-device", "computer", "private", "casual", "ranked"]),
  status: z.enum(["waiting", "active", "completed"]),
  board: z.array(mark.nullable()).length(9),
  turn: mark.nullable(),
  playerMark: mark,
  difficulty: z.enum(["easy", "medium", "hard", "extreme"]),
  players: z.object({ X: player, O: player }),
  result: z.object({
    kind: z.enum(["win", "draw", "resign", "forfeit"]),
    winner: mark.optional(),
    line: z.array(z.number().int().min(0).max(8)).optional(),
  }).nullable(),
  version: z.number().int().nonnegative(),
  matchup: matchup.optional(),
  presence: z.record(mark, z.object({
    state: z.enum(["connected", "disconnected", "not-joined", "not-applicable"]),
    graceExpiresAt: z.string().nullable(),
  })).optional(),
  invite: z.object({ status: z.enum(["active", "expired", "cancelled", "joined"]), expiresAt: z.string() }).optional(),
  ratingChange: z.record(mark, z.number()).optional(),
  createdAt: z.string().optional(),
  completedAt: z.string().nullable().optional(),
  viewer: z.object({ mark: mark.nullable().optional(), canMove: z.boolean(), canResign: z.boolean(), canRematch: z.boolean() }),
});

export const matchupSchema = matchup.extend({
  mode: z.enum(["same-device", "computer"]),
  playerMark: mark,
  difficulty: z.enum(["easy", "medium", "hard", "extreme"]),
});

export type Game = z.infer<typeof gameSchema>;
