import { describe, expect, it } from "vitest";
import { mapState, mapTask } from "./task";
import type { TaskView } from "@/lib/api/types";

const task: TaskView = {
  id: "task-1", title: "Request", source: "workspace", agent: "mail",
  state: "queued", created_at: "2026-11-26T00:00:00Z", updated_at: "2026-11-26T00:00:01Z",
};

describe("backend task mapping", () => {
  it.each([
    ["queued", "queued"], ["running", "running"],
    ["awaiting_approval", "waiting_approval"], ["completed", "completed"],
    ["failed", "error"], ["cancelled", "cancelled"], ["rejected", "rejected"],
  ])("maps %s to %s", (state, expected) => {
    expect(mapState(state)).toBe(expected);
  });

  it("preserves backend identity, agent and fixture provenance", () => {
    const mapped = mapTask({
      ...task, state: "awaiting_approval",
      analysis: {
        summary: "Summary", suggested_action: "Review", agent: "mail",
        category: "academic", priority: "normal", provenance: "fixture:deterministic-v1",
      },
    });
    expect(mapped).toMatchObject({
      id: task.id, agentId: "mail", status: "waiting_approval",
      result: "Summary Review", demo: true, updatedAt: task.updated_at,
    });
  });

  it("exposes sanitized worker failure details", () => {
    expect(mapTask({
      ...task, state: "failed",
      job: { status: "failed", attempts: 3, last_error: "ProviderTimeout" },
    }).result).toContain("ProviderTimeout");
  });
});
