import { defineConfig } from "@playwright/test";
// Smoke tests run at desktop and phone widths. Set APP_PASSWORD in the environment if the app is protected.
export default defineConfig({
  testDir: "e2e", timeout: 120_000,
  webServer: { command: "npm run dev -- -p 3100", port: 3100, reuseExistingServer: true, timeout: 120_000 },
  use: { baseURL: "http://localhost:3100" },
  projects: [
    { name: "desktop-1280", use: { viewport: { width: 1280, height: 800 } } },
    { name: "phone-390", use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
});
