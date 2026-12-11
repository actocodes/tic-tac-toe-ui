import { getHttpClient } from "@/shared/lib/http-client";
import { ExampleResponseSchema } from "@/features/example/schemas/example-response-schema";

/** Fetches and validates the example backend response. */
export async function fetchExampleResponse(apiBase: string) {
  // @todo Replace this example endpoint and schema when integrating the application's backend.
  const response = await getHttpClient(apiBase).get<unknown>("todos/1");
  return ExampleResponseSchema.parse(response.data);
}
