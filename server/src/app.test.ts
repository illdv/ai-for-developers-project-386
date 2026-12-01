import { app } from "./app.js";
import { describe, expect, it } from "vitest";

describe("smoke", () => {
  it("server responds on /api/health", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });
});
