import { defineConfig, devices } from "@playwright/test";

/** Run browser smoke tests against the generated static export. */
export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: "http://127.0.0.1:8000",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: "pnpm run build && pnpm run start",
    url: "http://127.0.0.1:8000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
