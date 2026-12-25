import { defineConfig } from "@playwright/test";

const PORT = 3400;

/** The installed Chrome, because the bundled Chromium can't play M4A. Set SITE to test a deployed copy instead of a local build. */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.SITE ?? `http://localhost:${PORT}`, channel: "chrome",
    launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
  },
  projects: [
    { name: "laptop", use: { viewport: { width: 1366, height: 768 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: process.env.SITE ? undefined : { command: `pnpm start -p ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI },
});
