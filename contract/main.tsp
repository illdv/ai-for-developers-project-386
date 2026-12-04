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
}
