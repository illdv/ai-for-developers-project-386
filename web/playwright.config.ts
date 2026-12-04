import { defineConfig, devices } from "@playwright/test";

// Порты отличаются от dev (3000/5173), чтобы прогон не конфликтовал с `mise run dev`.
const apiPort = 3100;
const webPort = 4173;

// Браузерный сценарий: собранный фронтенд (vite preview, /api проксируется)
// и настоящий сервер с системными часами. Сервер один на прогон, данные
// в памяти общие для всех тестов — создавайте сущности с уникальными id.
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${webPort}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run start:test -w server",
      cwd: "..",
      env: { PORT: String(apiPort) },
      url: `http://localhost:${apiPort}/api/health`,
      reuseExistingServer: false,
    },
    {
      command: `vite build && vite preview --port ${webPort} --strictPort`,
      env: { API_ORIGIN: `http://localhost:${apiPort}` },
      url: `http://localhost:${webPort}`,
      reuseExistingServer: false,
    },
  ],
});
