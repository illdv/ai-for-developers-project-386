import { createServer } from "node:net";
import { defineConfig, devices } from "@playwright/test";

// Свободный порт от ОС: параллельные прогоны (worktree, dev-сервер) не конфликтуют.
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer().once("error", reject);
    server.listen(0, () => {
      const address = server.address();
      server.close(() =>
        typeof address === "object" && address ? resolve(address.port) : reject(),
      );
    });
  });
}

// Конфиг перечитывается в каждом воркере: порты выбирает основной процесс
// и передаёт воркерам через окружение.
process.env.E2E_API_PORT ??= String(await freePort());
process.env.E2E_WEB_PORT ??= String(await freePort());
const apiUrl = `http://localhost:${process.env.E2E_API_PORT}`;
const webUrl = `http://localhost:${process.env.E2E_WEB_PORT}`;

// Браузерный сценарий: собранный фронтенд (vite preview, /api проксируется)
// и настоящий сервер с системными часами. Сервер один на прогон, данные
// в памяти общие для всех тестов — создавайте сущности с уникальными id.
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: webUrl,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run start:test -w server",
      cwd: "..",
      env: { PORT: process.env.E2E_API_PORT },
      url: `${apiUrl}/api/health`,
    },
    {
      command: `vite build && vite preview --port ${process.env.E2E_WEB_PORT} --strictPort`,
      env: { API_ORIGIN: apiUrl },
      url: webUrl,
    },
  ],
});
