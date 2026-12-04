import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedEventTypes } from "./store.js";
import { startServer } from "./test/server.js";

const now = Temporal.ZonedDateTime.from("2026-12-07T09:00[Europe/Moscow]");

let server: Awaited<ReturnType<typeof startServer>>;

beforeAll(async () => {
  server = await startServer(now, seedEventTypes);
});

afterAll(() => server.close());

describe("health", () => {
  it("server responds on /api/health", async () => {
    const res = await fetch(`${server.baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });
});

describe("каталог типов встреч", () => {
  it("отдаёт стартовые типы в порядке создания", async () => {
    const res = await fetch(`${server.baseUrl}/api/event-types`);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([
      {
        id: "intro",
        title: "Вступительный звонок",
        description: "Короткий вступительный звонок, чтобы познакомиться и обсудить задачи.",
        durationMinutes: 30,
      },
      { id: "30min", title: "Встреча на 30 минут", durationMinutes: 30 },
      { id: "15min", title: "Встреча на 15 минут", durationMinutes: 15 },
    ]);
  });

  it("отдаёт тип встречи по идентификатору", async () => {
    const res = await fetch(`${server.baseUrl}/api/event-types/15min`);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      id: "15min",
      title: "Встреча на 15 минут",
      durationMinutes: 15,
    });
  });

  it("отвечает 404 event_type_not_found на несуществующий тип", async () => {
    const res = await fetch(`${server.baseUrl}/api/event-types/nope`);

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "event_type_not_found", message: "Тип встречи не найден" },
    });
  });
});
