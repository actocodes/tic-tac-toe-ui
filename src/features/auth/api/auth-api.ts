import { z } from "zod";
import { getHttpClient } from "@/shared/lib/http-client";
import { identitySchema, sessionSchema } from "../schemas/auth";
import type { Credentials, Registration } from "../types/auth";

const errorSchema = z.object({ response: z.object({ status: z.number() }) });

export function errorStatus(error: unknown): number | undefined {
  const parsed = errorSchema.safeParse(error);
  return parsed.success ? parsed.data.response.status : undefined;
}

export async function signIn(base: string, credentials: Credentials) {
  const response = await getHttpClient(base).post<unknown>("identity/sign-in", credentials);
  return sessionSchema.parse(response.data);
}

export async function register(base: string, registration: Registration) {
  const response = await getHttpClient(base).post<unknown>("identity/register", registration);
  return sessionSchema.parse(response.data);
}

export async function guest(base: string, displayName: string) {
  const response = await getHttpClient(base).post<unknown>("identity/guest", { displayName });
  return sessionSchema.parse(response.data);
}

export async function getIdentity(base: string, token: string) {
  const response = await getHttpClient(base).get<unknown>("identity/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return identitySchema.parse(response.data);
}

export async function signOut(base: string, token: string) {
  await getHttpClient(base).post("identity/sign-out", undefined, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function requestRecovery(base: string, email: string) {
  await getHttpClient(base).post("identity/recovery", { email });
}

export async function resetPassword(base: string, token: string, password: string) {
  await getHttpClient(base).post("identity/reset-password", { token, password });
}
