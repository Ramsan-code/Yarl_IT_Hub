import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT ?? "3000";
const chromeChannel = process.env.E2E_CHROME_CHANNEL ?? "chromium";
const serverScript = process.env.E2E_PRODUCTION === "1" ? "start" : "dev";
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL, trace: "on-first-retry" },
  webServer: {
    command: `npm run ${serverScript} -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: chromeChannel },
    },
  ],
});
