"use client";

import { Badge, type BadgeTone } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import type { ConsoleEvent, EventKind } from "@/lib/events";

const TONE: Record<EventKind, BadgeTone> = {
  request: "neutral",
  response: "success",
  error: "error",
  message: "info",
  return: "warning",
  info: "neutral",
};

export interface EventLogProps {
  events: ConsoleEvent[];
  onClear: () => void;
}

export function EventLog({ events, onClear }: EventLogProps) {
  return (
    <section className="flex h-full flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="font-semibold">Event log</h2>
          <p className="text-xs text-slate-500">API calls, messages from the checkout, and return-page visits.</p>
        </div>
        <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={onClear} disabled={events.length === 0}>
          Clear
        </Button>
      </header>
      <ol className="flex-1 space-y-2 overflow-y-auto p-4">
        {events.length === 0 && <li className="text-sm text-slate-500">Nothing yet.</li>}
        {[...events].reverse().map((event) => (
          <li key={event.id} className="rounded-lg border border-slate-100 p-2">
            <div className="flex items-center gap-2 text-sm">
              <Badge tone={TONE[event.kind]}>{event.kind}</Badge>
              <span className="font-medium">{event.title}</span>
              <time className="ml-auto text-xs text-slate-400">{new Date(event.at).toLocaleTimeString()}</time>
            </div>
            {event.detail !== undefined && (
              <details className="mt-1">
                <summary className="cursor-pointer text-xs text-slate-500">Details</summary>
                <pre className="mt-1 max-h-64 overflow-auto rounded bg-slate-50 p-2 text-xs">
                  {typeof event.detail === "string" ? event.detail : JSON.stringify(event.detail, null, 2)}
                </pre>
              </details>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
