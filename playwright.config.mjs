import { defineConfig } from "@playwright/test";

const baseURL = process.env.GAME_URL || "http://127.0.0.1:4174/";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.mjs",
  workers: 1,
  reporter: "list",
  use: { baseURL, reducedMotion: "reduce" },
  webServer: process.env.GAME_URL
    ? undefined
    : {
        command: "node scripts/server.mjs",
        env: { PORT: "4174" },
        url: baseURL,
      },
});
