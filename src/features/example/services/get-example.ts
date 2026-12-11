import { fetchExampleResponse } from "@/features/example/api/example-api";
import type { Example } from "@/features/example/types/example";

/** Maps the backend example DTO to its domain representation. */
export async function getExample(apiBase: string): Promise<Example> {
  const response = await fetchExampleResponse(apiBase);

  return {
    id: response.id,
    title: response.title,
    isComplete: response.completed,
  };
}
