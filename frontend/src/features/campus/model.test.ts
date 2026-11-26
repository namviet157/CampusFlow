import { describe, expect, it } from "vitest";
import { agents, makeDemoTask, resolveAgent } from "./model";
import { EVENTS_PATH } from "@/lib/api/config";

describe("CampusFlow demo safety", () => {
  it("enables only Supervisor, Mail and Academic in the initial office", () => {
    expect(agents.filter((agent) => agent.enabled).map((agent) => agent.id)).toEqual([
      "supervisor",
      "mail",
      "academic",
    ]);
  });
  it("marks all generated task results explicitly as demo", () => {
    const task = makeDemoTask("Kiểm tra email học vụ hôm nay.", "task-1", "2026-11-24T15:34:00Z");
    expect(task.demo).toBe(true);
    expect(task.status).toBe("completed");
    expect(task.agentId).toBe("mail");
  });
  it("does not automatically approve external calendar events", () => {
    const task = makeDemoTask("Tạo lịch Google Calendar", "task-2", "2026-11-24T15:34:00Z");
    expect(task.status).toBe("waiting_approval");
  });
  it("requires approval for sending email", () => {
    expect(makeDemoTask("Gửi email cho giảng viên", "task-3", "2026-11-24T15:34:00Z").status).toBe(
      "waiting_approval",
    );
  });
  it("routes university announcements to the Academic agent", () => {
    expect(resolveAgent("Tìm những thông báo quan trọng của khoa.")).toBe("academic");
  });
  it("exposes the required event stream contract", () => {
    expect(EVENTS_PATH).toBe("/api/v1/events");
  });
});
