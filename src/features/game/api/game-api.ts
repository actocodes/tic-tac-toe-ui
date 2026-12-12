import { z } from "zod";
import { getHttpClient } from "@/shared/lib/http-client";
import { gameSchema, matchupSchema } from "../schemas/game";
import type { GameOptions } from "../types/game";

function headers(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function createMatchup(base: string, token: string, options: GameOptions) {
  const response = await getHttpClient(base).post<unknown>("api/multiplayer/matchups", {
    mode: options.mode === "local" ? "same-device" : "computer",
    playerMark: options.mark,
    ...(options.mode === "computer" ? { difficulty: options.difficulty } : {}),
  }, { headers: headers(token) });
  return matchupSchema.parse(response.data);
}

export async function createGame(base: string, token: string, matchupId: string, options: GameOptions) {
  const response = await getHttpClient(base).post<unknown>("api/multiplayer/games", {
    mode: options.mode === "local" ? "same-device" : "computer",
    matchupId,
  }, { headers: headers(token) });
  return z.object({ game: gameSchema }).parse(response.data).game;
}

export async function getGame(base: string, token: string, gameId: string) {
  const response = await getHttpClient(base).get<unknown>(`api/multiplayer/games/${gameId}`, { headers: headers(token) });
  return gameSchema.parse(response.data);
}

export async function move(base: string, token: string, gameId: string, version: number, position: number, moveId: string) {
  const response = await getHttpClient(base).post<unknown>(`api/multiplayer/games/${gameId}/moves`, {
    expectedVersion: version, position, moveId,
  }, { headers: headers(token) });
  return gameSchema.parse(response.data);
}

export async function resign(base: string, token: string, gameId: string, version: number, actionId: string) {
  const response = await getHttpClient(base).post<unknown>(`api/multiplayer/games/${gameId}/resign`, {
    expectedVersion: version, actionId,
  }, { headers: headers(token) });
  return gameSchema.parse(response.data);
}

export async function rematch(base: string, token: string, gameId: string) {
  const response = await getHttpClient(base).post<unknown>(`api/multiplayer/games/${gameId}/rematch`, undefined, { headers: headers(token) });
  return z.object({ status: z.enum(["ready", "pending", "not-requested", "declined"]), acceptedBy: z.array(z.enum(["X", "O"])).optional(), game: gameSchema.optional() }).parse(response.data);
}

export async function getRematch(base: string, token: string, gameId: string) {
  const response = await getHttpClient(base).get<unknown>(`api/multiplayer/games/${gameId}/rematch`, { headers: headers(token) });
  return z.object({ status: z.enum(["ready", "pending", "not-requested", "declined"]), acceptedBy: z.array(z.enum(["X", "O"])), game: gameSchema.optional() }).parse(response.data);
}

export async function declineRematch(base: string, token: string, gameId: string) {
  await getHttpClient(base).delete(`api/multiplayer/rematch-invites/${gameId}`, { headers: headers(token) });
}

export async function touchGame(base: string, token: string, gameId: string) {
  const response = await getHttpClient(base).post<unknown>(`api/multiplayer/games/${gameId}/presence`, undefined, { headers: headers(token) });
  return gameSchema.parse(response.data);
}

export async function getRating(base: string, token: string, playerId: string) {
  const response = await getHttpClient(base).get<unknown>(`api/multiplayer/players/${playerId}/rating`, { headers: headers(token) });
  return z.object({ rating: z.number() }).parse(response.data).rating;
}

export async function resetScore(base: string, token: string, matchupId: string, version: number) {
  const response = await getHttpClient(base).post<unknown>(`api/multiplayer/matchups/${matchupId}/reset`, {
    expectedVersion: version,
  }, { headers: headers(token) });
  return matchupSchema.parse(response.data);
}
