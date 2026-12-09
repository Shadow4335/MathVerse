import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: "e2e", webServer: { command: "npm run dev -- -p 3100", port: 3100, reuseExistingServer: true }, use: { baseURL: "http://localhost:3100", viewport: { width: 1280, height: 800 } } });
