import { z } from "zod";
import { getHttpClient } from "@/shared/lib/http-client";
import { gameSchema } from "@/features/game";

const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";
const mark = z.enum(["X", "O"]);
const queue = z.object({
  status: z.enum(["idle", "queued", "matched", "cancelled"]),
  mode: z.enum(["casual", "ranked"]).optional(),
  queuedAt: z.string().optional(),
  game: gameSchema.optional(),
});
const created = z.object({ game: gameSchema, inviteCode: z.string().optional() });
const rematch = z.object({ status: z.enum(["pending", "ready", "not-requested", "declined"]), acceptedBy: z.array(mark), game: gameSchema.optional() });
const invites = z.object({ invites: z.array(z.object({ gameId: z.uuid(), senderDisplayName: z.string(), createdAt: z.string(), expiresAt: z.string() })) });
const rematchInvites = z.object({ invites: z.array(z.object({ gameId: z.uuid(), senderDisplayName: z.string(), requestedAt: z.string() })) });
const profile = z.object({ clubHandle: z.string().nullable(), preferredMark: z.enum(["auto", "X", "O"]), soundEnabled: z.boolean(), hapticsEnabled: z.boolean(), allowFriendInvites: z.boolean() });
const stats = z.object({ rating: z.number(), wins: z.number(), draws: z.number(), losses: z.number(), winStreak: z.number() });
const leaderboard = z.object({ players: z.array(z.object({ rank: z.number(), playerId: z.string(), displayName: z.string(), rating: z.number(), gamesPlayed: z.number() })) });
const games = z.object({ games: z.array(gameSchema) });
const reportReceipt = z.object({ reportId: z.string(), category: z.enum(["opponent-behavior", "display-name", "suspicious-match"]), createdAt: z.string() });
const cancelInvite = z.object({ status: z.enum(["cancelled", "expired", "joined"]), gameId: z.uuid(), expiresAt: z.string() });

export type Profile = z.infer<typeof profile>;
export type Queue = z.infer<typeof queue>;
export type Rematch = z.infer<typeof rematch>;
export type ReportCategory = z.infer<typeof reportReceipt>["category"];

function client(token: string) {
  return { http: getHttpClient(base), config: { headers: { Authorization: `Bearer ${token}` } } };
}

export function hubApi(token: string) {
  const { http, config } = client(token);
  return {
    queue: async () => queue.parse((await http.get<unknown>("api/multiplayer/matchmaking", config)).data),
    joinQueue: async (mode: "casual" | "ranked", ratingRange: number | null) => queue.parse((await http.post<unknown>("api/multiplayer/matchmaking", { mode, ...(mode === "ranked" ? { ratingRange } : {}) }, config)).data),
    cancelQueue: async () => queue.parse((await http.delete<unknown>("api/multiplayer/matchmaking", config)).data),
    createRoom: async () => created.parse((await http.post<unknown>("api/multiplayer/games", { mode: "private" }, config)).data),
    invitePlayer: async (player: string) => created.parse((await http.post<unknown>("api/multiplayer/invites", { player }, config)).data),
    joinRoom: async (inviteCode: string) => created.parse((await http.post<unknown>("api/multiplayer/games/join", { inviteCode }, config)).data),
    game: async (id: string) => gameSchema.parse((await http.get<unknown>(`api/multiplayer/games/${id}`, config)).data),
    cancelInvite: async (id: string) => cancelInvite.parse((await http.delete<unknown>(`api/multiplayer/games/${id}/invite`, config)).data),
    invitations: async () => invites.parse((await http.get<unknown>("api/multiplayer/invites", config)).data).invites,
    rematchInvitations: async () => rematchInvites.parse((await http.get<unknown>("api/multiplayer/rematch-invites", config)).data).invites,
    acceptInvite: async (id: string) => created.parse((await http.post<unknown>(`api/multiplayer/invites/${id}/accept`, undefined, config)).data).game,
    declineInvite: async (id: string) => { await http.delete(`api/multiplayer/invites/${id}`, config); },
    declineRematch: async (id: string) => { await http.delete(`api/multiplayer/rematch-invites/${id}`, config); },
    acceptRematch: async (id: string) => rematch.parse((await http.post<unknown>(`api/multiplayer/games/${id}/rematch`, undefined, config)).data),
    rematchStatus: async (id: string) => rematch.parse((await http.get<unknown>(`api/multiplayer/games/${id}/rematch`, config)).data),
    history: async () => games.parse((await http.get<unknown>("api/multiplayer/players/me/history?limit=100", config)).data).games,
    stats: async () => stats.parse((await http.get<unknown>("api/multiplayer/players/me/stats", config)).data),
    leaderboard: async () => leaderboard.parse((await http.get<unknown>("api/multiplayer/leaderboard?limit=100", config)).data).players,
    profile: async () => profile.parse((await http.get<unknown>("identity/profile", config)).data),
    saveProfile: async (values: Profile) => profile.parse((await http.patch<unknown>("identity/profile", values, config)).data),
    saveName: async (displayName: string) => { await http.patch("identity/me", { displayName }, config); },
    requestDeletion: async () => { await http.post("identity/deletion-request", undefined, config); },
    report: async (id: string, category: ReportCategory, targetMark: "X" | "O" | undefined, details: string) => reportReceipt.parse((await http.post<unknown>(`api/multiplayer/games/${id}/reports`, { category, ...(targetMark ? { targetMark } : {}), details }, config)).data),
  };
}
