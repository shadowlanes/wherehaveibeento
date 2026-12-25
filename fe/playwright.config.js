import { defineConfig, devices } from "@playwright/test";

const PORT = 8110;

export default defineConfig({
  testDir: "./tests",
  timeout: 20_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome", // Uses the installed Chrome, so there is no browser to download
    serviceWorkers: "block", // It could answer before the fake API does. Only pwa.spec.js allows it.
    contextOptions: { reducedMotion: "reduce" }, // The globe jumps straight to its final position
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", testIgnore: "mobile.spec.js", use: { viewport: { width: 1280, height: 800 } } },
    { name: "phone", testIgnore: "borders.spec.js", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  // Tests the production build. The API is faked in tests/fakeApi.js.
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    timeout: 60_000,
  },
});
