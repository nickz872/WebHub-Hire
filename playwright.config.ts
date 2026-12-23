import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: { baseURL: "http://127.0.0.1:3123", browserName: "chromium", launchOptions: { args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] } },
  webServer: { command: "npm run start -- --hostname 127.0.0.1 --port 3123", url: "http://127.0.0.1:3123/api/health", timeout: 60_000, reuseExistingServer: false },
});
