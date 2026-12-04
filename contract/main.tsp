import "@typespec/http";
import "@typespec/openapi";
import "@typespec/openapi3";

using Http;
using OpenAPI;

/** API сервиса записи на звонки. Все времена — наивные ISO-строки Europe/Moscow без смещения. */
@service(#{ title: "Календарь звонков" })
@info(#{ version: "0.1.0" })
@server("/", "Тот же origin, что и фронтенд")
namespace CallCalendar;

/** Идентификатор типа встречи: slug из `a-z`, `0-9`, `-`, до 64 символов. */
@pattern("^[a-z0-9-]{1,64}$")
scalar EventTypeId extends string;

/** Тип встречи: опубликованный владельцем шаблон встречи. */
@example(#{
  id: "intro",
  title: "Вступительный звонок",
  description: "Короткий вступительный звонок, чтобы познакомиться и обсудить задачи.",
  durationMinutes: 30,
})
model EventType {
  /** Slug, заданный владельцем; стабильная часть URL страницы записи. */
  @example("intro")
  id: EventTypeId;

  /** Название, непустое после обрезки пробелов. */
  @minLength(1)
  @maxLength(100)
  title: string;

  /** Необязательное описание. */
  @maxLength(500)
  description?: string;

  /** Длительность встречи в минутах. */
  @minValue(15)
  @maxValue(540)
  durationMinutes: int32;
}

/** Календарная дата `YYYY-MM-DD` в Europe/Moscow. */
@pattern("^\\d{4}-\\d{2}-\\d{2}$")
scalar LocalDate extends string;

/** Время суток `HH:mm` в Europe/Moscow. */
@pattern("^\\d{2}:\\d{2}$")
scalar LocalTime extends string;

/** Рабочие часы владельца. */
@example(#{ start: "10:00", end: "19:00" })
model WorkingHours {
  /** Начало рабочего дня. */
  @example("10:00")
  start: LocalTime;

  /** Конец рабочего дня: встреча должна закончиться не позже. */
  @example("19:00")
  end: LocalTime;
}

/** Окно записи: 14 календарных дней `[завтра, завтра+13]` включительно. */
@example(#{ startDate: "2026-12-08", endDate: "2026-12-21" })
model BookingWindow {
  /** Первый день окна — завтра. */
  @example("2026-12-08")
  startDate: LocalDate;

  /** Последний день окна — завтра + 13 дней. */
  @example("2026-12-21")
  endDate: LocalDate;
}

/** Политика записи: таймзона, рабочие часы, шаг стартов и текущее окно записи. */
@example(#{
  timeZone: "Europe/Moscow",
  workingHours: #{ start: "10:00", end: "19:00" },
  slotStepMinutes: 30,
  bookingWindow: #{ startDate: "2026-12-08", endDate: "2026-12-21" },
})
model SchedulingPolicy {
  /** Таймзона всех времён API. */
  @example("Europe/Moscow")
  timeZone: "Europe/Moscow";

  /** Рабочие часы, рабочие дни — пн–пт. */
  @example(#{ start: "10:00", end: "19:00" })
  workingHours: WorkingHours;

  /** Шаг стартов слотов в минутах. */
  @example(30)
  slotStepMinutes: int32;

  /** Окно записи по часам сервера. */
  @example(#{ startDate: "2026-12-08", endDate: "2026-12-21" })
  bookingWindow: BookingWindow;
}

/** Свободные слоты одного дня окна записи. */
@example(#{ date: "2026-12-08", slots: #["10:00", "10:30"] })
model DaySlots {
  /** День окна записи. */
  @example("2026-12-08")
  date: LocalDate;

  /** Старты свободных слотов по возрастанию; нерабочий или занятый день — пустой список. */
  @example(#["10:00", "10:30"])
  slots: LocalTime[];
}

/** Свободные слоты типа встречи на всё окно записи. */
@example(#{ days: #[#{ date: "2026-12-08", slots: #["10:00", "10:30"] }] })
model Slots {
  /** Ровно 14 дней окна записи по возрастанию. */
  @example(#[#{ date: "2026-12-08", slots: #["10:00", "10:30"] }])
  days: DaySlots[];
}

/** Стабильный машинный код ошибки; UI ветвится по нему, а не по тексту. */
enum ErrorCode {
  invalid_body,
  event_type_not_found,
  duplicate_id,
}

/** Описание ошибки. */
model ErrorDetail {
  /** Стабильный код ошибки. */
  @example(ErrorCode.event_type_not_found)
  code: ErrorCode;

  /** Готовый к показу текст на русском. */
  @example("Тип встречи не найден")
  message: string;
}

/** Единое тело ошибки всех операций. */
@example(#{ error: #{ code: ErrorCode.event_type_not_found, message: "Тип встречи не найден" } })
model ErrorResponse {
  /** Код и текст ошибки. */
  @example(#{ code: ErrorCode.event_type_not_found, message: "Тип встречи не найден" })
  error: ErrorDetail;
}

/** Тип встречи не найден. */
@error
model NotFoundResponse {
  @statusCode statusCode: 404;
  @body body: ErrorResponse;
}

/** Тело запроса не прошло схему: невалидный JSON или нарушены правила полей. */
@error
model BadRequestResponse {
  @statusCode statusCode: 400;
  @body body: ErrorResponse;
}

/** Запрос конфликтует с текущим состоянием сервера. */
@error
model ConflictResponse {
  @statusCode statusCode: 409;
  @body body: ErrorResponse;
}

/** Состояние сервера. */
@example(#{ status: "ok" })
model Health {
  /** Сервер отвечает. */
  @example("ok")
  status: "ok";
}

/** Проверка живости сервера. */
@tag("health")
@route("/api/health")
@get
@returnsDoc("Сервер жив.")
@operationId("getHealth")
op getHealth(): Health;

/** Правила записи. */
@tag("scheduling-policy")
@route("/api/scheduling-policy")
@get
@returnsDoc("Политика записи и текущее окно записи.")
@operationId("getSchedulingPolicy")
op getSchedulingPolicy(): SchedulingPolicy;

/** Типы встреч. */
@tag("event-types")
@route("/api/event-types")
namespace EventTypes {
  /** Каталог типов встреч в порядке создания. */
  @get
  @returnsDoc("Все типы встреч, сначала стартовые, новые в конце.")
  @operationId("listEventTypes")
  op list(): EventType[];

  /** Создание типа встречи владельцем; тип сразу появляется в конце каталога. */
  @post
  @returnsDoc("Созданный тип встречи.")
  @operationId("createEventType")
  op create(
    /** Новый тип встречи; `id` не должен совпадать с существующим. */
    @body body: EventType,
  ):
    | {
        @statusCode statusCode: 201;
        @body body: EventType;
      }
    | BadRequestResponse
    | ConflictResponse;

  /** Тип встречи по идентификатору. */
  @get
  @returnsDoc("Найденный тип встречи.")
  @operationId("getEventType")
  op get(
    /** Идентификатор (slug) типа встречи. */
    @path id: string,
  ): EventType | NotFoundResponse;

  /** Свободные слоты типа встречи по дням окна записи. */
  @route("/{id}/slots")
  @get
  @returnsDoc("Ровно 14 дней окна записи со свободными слотами.")
  @operationId("listSlots")
  op listSlots(
    /** Идентификатор (slug) типа встречи. */
    @path id: string,
  ): Slots | NotFoundResponse;
}
