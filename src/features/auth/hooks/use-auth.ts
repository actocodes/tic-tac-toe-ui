"use client";

import { useEffect, useState } from "react";
import * as auth from "../services/auth-service";
import type { Credentials, Registration, Session } from "../types/auth";

const sessionKey = "tic-tac-toe-session";
const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const token = sessionStorage.getItem(sessionKey);
        if (token) {
          const identity = await auth.getIdentity(apiBase, token);
          if (active) setSession({ identity, token });
        }
      } catch (caught) {
        if (auth.errorStatus(caught) === 401) {
          sessionStorage.removeItem(sessionKey);
        } else if (active) {
          setError("We couldn't restore your session. Check your connection and reload the page.");
        }
      } finally {
        if (active) setChecking(false);
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  async function save(next: Session) {
    sessionStorage.setItem(sessionKey, next.token);
    setSession(next);
  }

  async function authenticate(kind: "sign-in" | "register" | "guest", values: Registration) {
    setError("");
    try {
      const credentials: Credentials = { email: values.email, password: values.password };
      const next = kind === "sign-in" ? await auth.signIn(apiBase, credentials)
        : kind === "register" ? await auth.register(apiBase, values)
          : await auth.guest(apiBase, values.displayName);
      await save(next);
    } catch (caught) {
      const status = auth.errorStatus(caught);
      setError(kind === "sign-in" && status === 401
        ? "Email or password didn't match. Check your details and try again."
        : kind === "register" && status === 409
          ? "An account with this email already exists. Sign in or use a different email."
          : "We couldn't start your session. Check your connection and try again.");
    }
  }

  async function endSession() {
    if (!session) return false;
    setError("");
    try {
      await auth.signOut(apiBase, session.token);
      sessionStorage.removeItem(sessionKey);
      setSession(null);
      return true;
    } catch {
      setError("We couldn't sign you out. Check your connection and try again.");
      return false;
    }
  }

  return { session, checking, error, setError, authenticate, endSession };
}

export function useRecovery() {
  async function request(email: string) { await auth.requestRecovery(apiBase, email); }
  async function reset(token: string, password: string) { await auth.resetPassword(apiBase, token, password); }
  return { request, reset, errorStatus: auth.errorStatus };
}
