import { defineConfig, devices } from "@playwright/test";
const testPort = process.env.AARIKA_TEST_PORT ?? "3000";
const connected = Boolean(
  process.env.AARIKA_TEST_EMAIL && process.env.AARIKA_TEST_PASSWORD,
);
const preview = process.env.AARIKA_TEST_BASE_URL
  ? new URL(process.env.AARIKA_TEST_BASE_URL)
  : undefined;
if (
  preview &&
  (preview.protocol !== "https:" || preview.href !== preview.origin + "/")
)
  throw new Error("AARIKA_TEST_BASE_URL must be an HTTPS origin.");
if (preview && connected)
  throw new Error(
    "Connected tests require the local app and an isolated test database.",
  );
const baseURL = preview?.origin ?? "http://localhost:" + testPort;
const previewState = preview && process.env.AARIKA_TEST_PREVIEW_STATE;
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  use: {
    ...devices["iPhone 13"],
    browserName: "chromium",
    baseURL,
    channel: process.env.AARIKA_BROWSER_CHANNEL || undefined,
    storageState: previewState || undefined,
    trace: connected || previewState ? "off" : "retain-on-failure",
  },
  webServer: preview
    ? undefined
    : {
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
