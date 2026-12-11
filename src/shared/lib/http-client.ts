import axios, { type AxiosInstance } from "axios";
import * as retryAxios from "retry-axios";

let client: AxiosInstance | undefined;
let configuredBase: string | undefined;

/** Returns the shared HTTP client configured for the public backend URL. */
export function getHttpClient(apiBase: string): AxiosInstance {
  if (!client || configuredBase !== apiBase) {
    client = axios.create({
      baseURL: `${apiBase.replace(/\/+$/, "")}/`,
      timeout: 10_000,
      headers: { Accept: "application/json" },
    });
    client.defaults.raxConfig = { retry: 2, jitter: "full" };
    retryAxios.attach(client);
    configuredBase = apiBase;
  }

  return client;
}
