import { defineConfig, devices } from "@playwright/test";
const testPort = process.env.AARIKA_TEST_PORT ?? "3000";
const connected = Boolean(
  process.env.AARIKA_TEST_EMAIL && process.env.AARIKA_TEST_PASSWORD,
);
const baseURL = "http://localhost:" + testPort;
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  use: {
    ...devices["iPhone 13"],
    browserName: "chromium",
    baseURL,
    channel: process.env.AARIKA_BROWSER_CHANNEL || undefined,
    trace: connected ? "off" : "retain-on-failure",
  },
  webServer: {
    command: "node dist/api/server.mjs",
    url: baseURL + "/api/v1/health",
    stdout: "pipe",
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: testPort,
      SUPABASE_URL: connected ? (process.env.SUPABASE_URL ?? "") : "",
      SUPABASE_PUBLISHABLE_KEY: connected
        ? (process.env.SUPABASE_PUBLISHABLE_KEY ?? "")
        : "",
      WISPR_API_KEY: "",
      ELEVENLABS_API_KEY: "",
      ELEVENLABS_VOICE_ID: "",
      GEMINI_API_KEY: "",
    },
  },
});
