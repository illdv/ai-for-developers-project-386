import type { components } from "./generated/api.js";

export type EventType = components["schemas"]["EventType"];
type ErrorCode = components["schemas"]["ErrorCode"];
type ErrorResponse = components["schemas"]["ErrorResponse"];

export function errorBody(code: ErrorCode, message: string): ErrorResponse {
  return { error: { code, message } };
}
