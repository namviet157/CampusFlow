import { afterEach, describe, expect, it, vi } from "vitest";
import { parseEventStream, runEventStream } from "./events";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("SSE parsing", () => {
  it("keeps partial frames and accepts CRLF, comments and multiline JSON", () => {
    const parsed = parseEventStream(
      ': heartbeat\r\n\r\nid: 4\r\nevent: task\r\ndata: {"task_id":"t",\r\ndata: "state":"running"}\r\n\r\nid: 5',
    );
    expect(parsed.events).toEqual([
      { id: 4, type: "task", task_id: "t", state: "running" },
    ]);
    expect(parsed.rest).toBe("id: 5");
  });

  it("ignores malformed frames without losing subsequent events", () => {
    expect(parseEventStream('data: invalid\n\nevent: session_expired\ndata: {}\n\n').events)
      .toEqual([{ id: null, type: "session_expired" }]);
  });
});

describe("SSE lifecycle", () => {
  it("backs off on EOF, resumes with the cursor and drops duplicate/older events", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const frame = (id: number) => `id: ${id}\ndata: {"state":"running"}\n\n`;
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(frame(4)))
      .mockResolvedValueOnce(new Response(frame(4) + frame(3) + frame(5)));
    vi.stubGlobal("fetch", fetchMock);
    const onEvent = vi.fn((event) => { if (event.id === 5) controller.abort(); });
    const done = runEventStream({
      signal: controller.signal, onEvent, onStatus: vi.fn(), onUnauthorized: vi.fn(),
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    await done;
    expect(fetchMock.mock.calls[1]?.[1].headers["Last-Event-ID"]).toBe("4");
    expect(onEvent.mock.calls.map(([event]) => event.id)).toEqual([4, 5]);
  });

  it.each([401, "expired"])("ends the stream on session loss (%s)", async (kind) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      kind === 401 ? new Response(null, { status: 401 })
        : new Response('event: session_expired\ndata: {}\n\n'),
    ));
    const onUnauthorized = vi.fn();
    await runEventStream({
      signal: new AbortController().signal,
      onEvent: vi.fn(), onStatus: vi.fn(), onUnauthorized,
    });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});
