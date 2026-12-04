import { Hono } from "hono";
import { errorBody, type EventType } from "./api.js";
import { freeSlots, schedulingPolicy } from "./scheduling.js";
import { createStore } from "./store.js";

export type AppDeps = {
  // Текущее время в Europe/Moscow: прод — системные часы, тесты — фиксированные.
  now: () => Temporal.ZonedDateTime;
  // Стартовые типы встреч: прод — seed, тесты — seed и нужные им типы.
  eventTypes: EventType[];
};

export function createApp(deps: AppDeps) {
  const store = createStore(deps.eventTypes);

  return new Hono()
    .get("/api/health", (c) => c.json({ status: "ok" }))
    .get("/api/scheduling-policy", (c) => c.json(schedulingPolicy(deps.now())))
    .get("/api/event-types", (c) => c.json(store.listEventTypes()))
    .get("/api/event-types/:id", (c) => {
      const eventType = store.findEventType(c.req.param("id"));
      if (!eventType) {
        return c.json(errorBody("event_type_not_found", "Тип встречи не найден"), 404);
      }
      return c.json(eventType);
    })
    .get("/api/event-types/:id/slots", (c) => {
      const eventType = store.findEventType(c.req.param("id"));
      if (!eventType) {
        return c.json(errorBody("event_type_not_found", "Тип встречи не найден"), 404);
      }
      return c.json({
        days: freeSlots(deps.now(), eventType.durationMinutes, store.busyIntervals()),
      });
    });
}
