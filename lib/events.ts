export type EventKind = "request" | "response" | "error" | "message" | "return" | "info";

export interface ConsoleEvent {
  id: string;
  at: string;
  kind: EventKind;
  title: string;
  detail?: unknown;
}

export function createEvent(kind: EventKind, title: string, detail?: unknown): ConsoleEvent {
  return {
    id: Math.random().toString(36).slice(2, 10),
    at: new Date().toISOString(),
    kind,
    title,
    detail,
  };
}
