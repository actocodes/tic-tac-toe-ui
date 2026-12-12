"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as presence from "../services/presence-service";

const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";

export function usePresence(token: string) {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const stop = useRef<() => Promise<void>>(async () => {});
  const retry = useRef<() => void>(() => {});
  const resume = useRef<() => void>(() => {});

  useEffect(() => {
    let active = true;
    let leaving = false;
    const enqueue = (work: () => Promise<void>) => {
      const next = queue.current.then(work);
      queue.current = next;
      return next;
    };
    const pulse = () => {
      if (!active || leaving) return;
      void enqueue(async () => {
        if (!active || leaving) return;
        try {
          await presence.heartbeat(apiBase, token);
          if (!active || leaving) return;
          const value = await presence.onlineCount(apiBase, token);
          if (active && !leaving) { setCount(value); setError(false); }
        } catch {
          if (active && !leaving) { setCount(null); setError(true); }
        }
      });
    };
    let leavePromise: Promise<void> | undefined;
    let timer: ReturnType<typeof setInterval>;
    const leave = () => {
      if (leavePromise) return leavePromise;
      leaving = true;
      clearInterval(timer);
      leavePromise = enqueue(async () => {
        try {
          await presence.leave(apiBase, token);
        } catch {
          if (active) setError(true);
          else console.warn("Could not clear lobby presence; it will expire automatically.");
        }
      });
      return leavePromise;
    };
    retry.current = pulse;
    stop.current = leave;
    resume.current = () => {
      if (!active || !leaving) return;
      leaving = false;
      leavePromise = undefined;
      pulse();
      timer = setInterval(pulse, 25_000);
    };
    pulse();
    timer = setInterval(pulse, 25_000);
    return () => {
      active = false;
      void leave();
    };
  }, [token]);

  const retryPresence = useCallback(() => retry.current(), []);
  const leavePresence = useCallback(() => stop.current(), []);
  const resumePresence = useCallback(() => resume.current(), []);
  return { count, error, retryPresence, leavePresence, resumePresence };
}
