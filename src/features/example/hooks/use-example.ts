"use client";

import { useQuery } from "@tanstack/react-query";
import { getExample } from "@/features/example/services/get-example";

/** Loads and caches server state for the example feature. */
export function useExample() {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "https://jsonplaceholder.typicode.com";
  return useQuery({
    queryKey: ["example", apiBase],
    queryFn: () => getExample(apiBase),
  });
}
