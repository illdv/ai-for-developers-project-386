import { Hono } from "hono";
import { errorBody } from "./api.js";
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
    .get("/api/event-types/:id", (c) => {
      const eventType = store.findEventType(c.req.param("id"));
      if (!eventType) {
        return c.json(errorBody("event_type_not_found", "Тип встречи не найден"), 404);
      }
      return c.json(eventType);
    });
}
