import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
// Playwright restarts a worker after a failure; keep fixture credentials stable for this run.
process.env.E2E_ACCOUNT_SUFFIX ??= randomUUID().slice(0, 8);
process.env.E2E_ACCOUNT_PASSWORD ??= randomUUID() + randomUUID();
process.env.E2E_DATABASE_PATH ??= join(tmpdir(), `newsroom-e2e-${randomUUID()}`, "test.sqlite");
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://localhost:3100",
    headless: true,
    channel: process.env.PLAYWRIGHT_CHANNEL ?? "msedge",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next dev --port 3100",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      DATABASE_PATH: process.env.E2E_DATABASE_PATH,
      APP_ORIGIN: "http://localhost:3100",
    },
  },
});
