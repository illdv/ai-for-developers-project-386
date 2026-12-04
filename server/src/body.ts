import type { Context } from "hono";
import type { z } from "zod";
import { errorBody } from "./api.js";

type BodyResult<T> = { ok: true; data: T } | { ok: false; response: Response };

// Тело запроса по zod-схеме: невалидный JSON и нарушение схемы — 400 invalid_body
// с текстом первой ошибки (сообщения схем пишутся готовыми к показу).
export async function readJsonBody<T extends z.ZodType>(
  c: Context,
  schema: T,
): Promise<BodyResult<z.output<T>>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return {
      ok: false,
      response: c.json(errorBody("invalid_body", "Тело запроса — не JSON"), 400),
    };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Тело запроса не прошло проверку";
    return { ok: false, response: c.json(errorBody("invalid_body", message), 400) };
  }
  return { ok: true, data: parsed.data };
}
