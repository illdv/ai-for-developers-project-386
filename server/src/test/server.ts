import { serve } from "@hono/node-server";
import type { EventType } from "../api.js";
import { createApp } from "../app.js";

// Настоящий serve() на ephemeral-порту; часы фиксированы, чтобы правила
// времени были детерминированы.
export async function startServer(now: Temporal.ZonedDateTime, eventTypes: EventType[]) {
  const server = serve({ fetch: createApp({ now: () => now, eventTypes }).fetch, port: 0 });
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("server has no TCP address");
  }
  return {
    baseUrl: `http://localhost:${address.port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
