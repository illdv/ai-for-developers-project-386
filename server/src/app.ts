import { Hono } from "hono";
import { errorBody } from "./api.js";
import { readJsonBody } from "./body.js";
import { newEventTypeSchema } from "./schemas.js";
import { createStore } from "./store.js";

export type AppDeps = {
  // Текущее время в Europe/Moscow: прод — системные часы, тесты — фиксированные.
  now: () => Temporal.ZonedDateTime;
};

export function createApp(_deps: AppDeps) {
  const store = createStore();

  return new Hono()
    .get("/api/health", (c) => c.json({ status: "ok" }))
    .get("/api/event-types", (c) => c.json(store.listEventTypes()))
    .post("/api/event-types", async (c) => {
      const body = await readJsonBody(c, newEventTypeSchema);
      if (!body.ok) return body.response;
      if (!store.addEventType(body.data)) {
        return c.json(
          errorBody("duplicate_id", `Тип встречи с id «${body.data.id}» уже существует`),
          409,
        );
      }
      return c.json(body.data, 201);
    })
    .get("/api/event-types/:id", (c) => {
      const eventType = store.findEventType(c.req.param("id"));
      if (!eventType) {
        return c.json(errorBody("event_type_not_found", "Тип встречи не найден"), 404);
      }
      return c.json(eventType);
    });
}
