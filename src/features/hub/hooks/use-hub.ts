"use client";

import { useMemo } from "react";
import { hubApi } from "../services/hub-service";
export type { Profile, Queue, Rematch, ReportCategory } from "../services/hub-service";

export function useHub(token: string) {
  return useMemo(() => hubApi(token), [token]);
}
