import { defineConfig, devices } from "@playwright/test";
import "dotenv/config";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  workers: 1,
  use: { baseURL: "http://localhost:3100", ...devices["Desktop Chrome"], viewport: { width: 360, height: 780 } },
  webServer: {
    command: "npm run start -- -p 3100",
    url: "http://localhost:3100/fr",
    reuseExistingServer: false,
    timeout: 120_000,
    // Les tests n'appellent jamais la vraie API.
    env: { AI_FAKE: "1", AI_PROVIDER: "", DAILY_INTERVIEW_QUOTA: "3", BLOB_READ_WRITE_TOKEN: "", AZURE_SPEECH_KEY: "" },
  },
});
