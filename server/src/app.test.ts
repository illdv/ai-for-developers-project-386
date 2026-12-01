import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serve } from "@hono/node-server";
import { app } from "./app.js";

describe("smoke", () => {
  let server: ReturnType<typeof serve>;
  let baseUrl: string;

  beforeAll(() => {
    server = serve({ fetch: app.fetch, port: 0 });
    return new Promise<void>((resolve) => {
      server.on("listening", () => {
        const address = server.address();
        if (address && typeof address === "object") {
          baseUrl = `http://localhost:${address.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(() => {
    server.close();
  });

  it("server responds on /api/health", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });
});
