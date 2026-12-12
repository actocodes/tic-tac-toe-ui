import { getHttpClient } from "@/shared/lib/http-client";
import { onlineCountSchema } from "../schemas/presence";

function headers(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function heartbeat(base: string, token: string) {
  await getHttpClient(base).post("api/multiplayer/players/me/presence", undefined, { headers: headers(token) });
}

export async function onlineCount(base: string, token: string) {
  const response = await getHttpClient(base).get<unknown>("api/multiplayer/players/online", { headers: headers(token) });
  return onlineCountSchema.parse(response.data).count;
}

export async function leave(base: string, token: string) {
  await getHttpClient(base).delete("api/multiplayer/players/me/presence", { headers: headers(token) });
}
