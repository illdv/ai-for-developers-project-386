import { Mutex } from "async-mutex";
import { Hono } from "hono";
import { errorBody, type Booking, type EventType, type Meeting } from "./api.js";
import { readJsonBody } from "./body.js";
import { checkStart, freeSlots, overlapsBusy, schedulingPolicy } from "./scheduling.js";
import { newBookingSchema, newEventTypeSchema } from "./schemas.js";
import { createStore } from "./store.js";

export type AppDeps = {
  // Текущее время в Europe/Moscow: прод — системные часы, тесты — фиксированные.
  now: () => Temporal.ZonedDateTime;
  // Стартовые типы встреч: прод — seed, тесты — seed и нужные им типы.
  eventTypes: EventType[];
};

export function createApp(deps: AppDeps) {
  const store = createStore(deps.eventTypes);
  // Проверка пересечения и запись встречи — одна критическая секция:
  // из одновременных бронирований одного времени успешно только одно.
  const bookingLock = new Mutex();

  return new Hono()
    .get("/api/health", (c) => c.json({ status: "ok" }))
    .get("/api/scheduling-policy", (c) => c.json(schedulingPolicy(deps.now())))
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
    })
    .get("/api/event-types/:id/slots", (c) => {
      const eventType = store.findEventType(c.req.param("id"));
      if (!eventType) {
        return c.json(errorBody("event_type_not_found", "Тип встречи не найден"), 404);
      }
      return c.json({
        days: freeSlots(deps.now(), eventType.durationMinutes, store.busyIntervals()),
      });
    })
    .post("/api/bookings", async (c) => {
      const body = await readJsonBody(c, newBookingSchema);
      if (!body.ok) return body.response;
      const { eventTypeId, guestName, guestEmail } = body.data;
      const eventType = store.findEventType(eventTypeId);
      if (!eventType) {
        return c.json(errorBody("event_type_not_found", "Тип встречи не найден"), 404);
      }
      const checked = checkStart(deps.now(), body.data.start, eventType.durationMinutes);
      if (!checked.ok) return c.json(errorBody("invalid_start", checked.message), 400);
      const { start, end } = checked.interval;
      const booked = await bookingLock.runExclusive(() => {
        if (overlapsBusy(checked.interval, store.busyIntervals())) return false;
        store.addMeeting({ start, end, eventType, guestName, guestEmail });
        return true;
      });
      if (!booked) {
        return c.json(errorBody("slot_conflict", "Время только что заняли, выберите другое"), 409);
      }
      const booking: Booking = {
        eventTypeId,
        start: formatDateTime(start),
        end: formatDateTime(end),
        guestName,
        guestEmail,
      };
      return c.json(booking, 201);
    })
    .get("/api/bookings", (c) => {
      // Предстоящие — ещё не закончившиеся: идущая встреча видна до конца,
      // окно записи список не обрезает.
      const now = deps.now().toPlainDateTime();
      const upcoming = store
        .listMeetings()
        .filter((meeting) => Temporal.PlainDateTime.compare(meeting.end, now) > 0)
        .sort((a, b) => Temporal.PlainDateTime.compare(a.start, b.start))
        .map(({ eventType, start, end, guestName, guestEmail }): Meeting => ({
          eventType: {
            id: eventType.id,
            title: eventType.title,
            durationMinutes: eventType.durationMinutes,
          },
          start: formatDateTime(start),
          end: formatDateTime(end),
          guestName,
          guestEmail,
        }));
      return c.json(upcoming);
    });
}

function formatDateTime(value: Temporal.PlainDateTime) {
  return value.toString({ smallestUnit: "minute" });
}
