import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedEventTypes } from "./store.js";
import { startServer } from "./test/server.js";

const now = Temporal.ZonedDateTime.from("2026-12-07T09:00[Europe/Moscow]");

let server: Awaited<ReturnType<typeof startServer>>;

beforeAll(async () => {
  server = await startServer(() => now, seedEventTypes);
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

describe("создание типа встречи", () => {
  let owner: Awaited<ReturnType<typeof startServer>>;

  beforeAll(async () => {
    owner = await startServer(() => now, seedEventTypes);
  });

  afterAll(() => owner.close());

  const post = (body: unknown) =>
    fetch(`${owner.baseUrl}/api/event-types`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  const valid = {
    id: "demo-60",
    title: "Разбор проекта",
    description: "Час на разбор кода.",
    durationMinutes: 60,
  };

  it("отвечает 201 созданным типом, и он последний в каталоге", async () => {
    const res = await post(valid);

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual(valid);
    const catalog = await (await fetch(`${owner.baseUrl}/api/event-types`)).json();
    expect(catalog).toEqual([
      expect.objectContaining({ id: "intro" }),
      expect.objectContaining({ id: "30min" }),
      expect.objectContaining({ id: "15min" }),
      valid,
    ]);
  });

  it("создаёт тип без описания на граничных длительностях", async () => {
    const shortest = await post({ id: "min-15", title: "Коротко", durationMinutes: 15 });
    const longest = await post({ id: "max-540", title: "Весь день", durationMinutes: 540 });

    expect(shortest.status).toBe(201);
    expect(await shortest.json()).toEqual({ id: "min-15", title: "Коротко", durationMinutes: 15 });
    expect(longest.status).toBe(201);
  });

  it.each([
    ["slug с заглавными", { ...valid, id: "Demo" }],
    ["slug с пробелом", { ...valid, id: "demo call" }],
    ["пустой slug", { ...valid, id: "" }],
    ["slug длиннее 64", { ...valid, id: "a".repeat(65) }],
    ["пустое название", { ...valid, title: "" }],
    ["название из пробелов", { ...valid, title: "   " }],
    ["название длиннее 100", { ...valid, title: "а".repeat(101) }],
    ["описание длиннее 500", { ...valid, description: "а".repeat(501) }],
    ["длительность 14", { ...valid, durationMinutes: 14 }],
    ["длительность 541", { ...valid, durationMinutes: 541 }],
    ["нецелая длительность", { ...valid, durationMinutes: 30.5 }],
    ["длительность строкой", { ...valid, durationMinutes: "30" }],
    ["нет обязательных полей", {}],
    ["невалидный JSON", "{"],
  ])("отвечает 400 invalid_body: %s", async (_case, body) => {
    const res = await post(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: "invalid_body", message: expect.any(String) },
    });
  });

  it("отвечает 409 duplicate_id на существующий id", async () => {
    const res = await post({ ...valid, id: "intro" });

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: { code: "duplicate_id", message: "Тип встречи с id «intro» уже существует" },
    });
  });
});
