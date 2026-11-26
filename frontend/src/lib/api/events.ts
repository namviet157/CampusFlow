import { EVENTS_PATH } from "./config";

export type TaskEvent = {
  id: number | null;
  type: string;
  task_id?: string;
  state?: string;
  [key: string]: unknown;
};

export type ParsedStream = {
  events: TaskEvent[];
  rest: string;
};

/** Parse complete SSE frames from a growing buffer. */
export function parseEventStream(input: string): ParsedStream {
  const buffer = input.replace(/\r\n/g, "\n");
  const blocks = buffer.split("\n\n");
  const rest = blocks.pop() ?? "";
  const events: TaskEvent[] = [];

  for (const block of blocks) {
    if (!block.trim()) continue;
    let id: number | null = null;
    let eventName = "message";
    const data: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith(":")) continue;
      const index = line.indexOf(":");
      if (index < 0) continue;
      const field = line.slice(0, index);
      const value = line.slice(index + 1).replace(/^ /, "");
      if (field === "id") {
        const parsed = Number(value);
        id = Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
      } else if (field === "event") {
        eventName = value;
      } else if (field === "data") {
        data.push(value);
      }
    }
    if (!data.length) continue;
    try {
      const payload = JSON.parse(data.join("\n")) as Record<string, unknown>;
      events.push({ ...payload, id, type: String(payload["type"] ?? eventName) });
    } catch {
      // Ignore malformed frames; the next reconciliation fetch repairs state.
    }
  }

  return { events, rest };
}

export type StreamHandlers = {
  onEvent: (event: TaskEvent) => void;
  onUnauthorized: () => void;
  onStatus: (connected: boolean) => void;
  signal: AbortSignal;
};

const MAX_BACKOFF = 15_000;

/** Reconnectable SSE reader. Uses fetch so the httpOnly session cookie and Last-Event-ID work. */
export async function runEventStream(handlers: StreamHandlers): Promise<void> {
  let cursor: number | null = null;
  let backoff = 1_000;
  let seen = new Set<number>();

  while (!handlers.signal.aborted) {
    try {
      const response = await fetch(EVENTS_PATH, {
        credentials: "same-origin",
        headers: {
          Accept: "text/event-stream",
          ...(cursor ? { "Last-Event-ID": String(cursor) } : {}),
        },
        signal: handlers.signal,
      });
      if (response.status === 401) {
        handlers.onUnauthorized();
        return;
      }
      if (!response.ok || !response.body) throw new Error(`SSE ${response.status}`);

      handlers.onStatus(true);
      backoff = 1_000;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parsed = parseEventStream(buffer);
          buffer = parsed.rest;
          for (const event of parsed.events) {
            if (event.type === "session_expired") {
              handlers.onUnauthorized();
              return;
            }
            if (event.id !== null) {
              if (seen.has(event.id) || (cursor !== null && event.id <= cursor)) continue;
              seen.add(event.id);
              if (seen.size > 500) seen = new Set([...seen].slice(-250));
              cursor = event.id;
            }
            handlers.onEvent(event);
          }
        }
      } finally {
        await reader.cancel().catch(() => undefined);
        reader.releaseLock();
      }
    } catch {
      if (handlers.signal.aborted) return;
    }
    handlers.onStatus(false);
    if (handlers.signal.aborted) return;
    // EOF needs backoff too, otherwise a closing server causes a hot loop.
    await new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        handlers.signal.removeEventListener("abort", finish);
        resolve();
      };
      const timer = setTimeout(finish, backoff);
      handlers.signal.addEventListener("abort", finish, { once: true });
    });
    backoff = Math.min(backoff * 2, MAX_BACKOFF);
  }
}
