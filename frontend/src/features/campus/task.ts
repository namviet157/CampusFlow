import type { TaskDetailView, TaskView } from "@/lib/api/types";
import type { AgentId, Task, TaskStatus } from "./model";

export const statusMeta: Record<
  TaskStatus,
  { vi: string; en: string; tone: "neutral" | "amber" | "blue" | "green" | "pink" }
> = {
  queued: { vi: "Đã xếp hàng", en: "Queued", tone: "neutral" },
  running: { vi: "Đang xử lý", en: "Running", tone: "blue" },
  waiting_approval: { vi: "Cần bạn duyệt", en: "Needs your review", tone: "amber" },
  completed: { vi: "Hoàn tất", en: "Completed", tone: "green" },
  error: { vi: "Thất bại", en: "Failed", tone: "pink" },
  cancelled: { vi: "Đã hủy", en: "Cancelled", tone: "neutral" },
  rejected: { vi: "Đã từ chối", en: "Rejected", tone: "pink" },
};

const stateLabels: Record<string, string> = {
  queued: "Đã đưa vào hàng đợi bền vững",
  running: "Agent đang xử lý",
  awaiting_approval: "Đã có kết quả, chờ bạn duyệt",
  completed: "Đã ghi nhận quyết định",
  failed: "Xử lý thất bại",
  cancelled: "Đã hủy công việc",
  rejected: "Bạn đã từ chối kết quả",
};

export function mapState(state: string): TaskStatus {
  switch (state) {
    case "queued":
      return "queued";
    case "running":
      return "running";
    case "awaiting_approval":
      return "waiting_approval";
    case "completed":
      return "completed";
    case "failed":
      return "error";
    case "cancelled":
      return "cancelled";
    case "rejected":
      return "rejected";
    default:
      return "queued";
  }
}

function defaultResult(status: TaskStatus): string {
  switch (status) {
    case "queued":
      return "Yêu cầu đã được lưu trên máy chủ và đang chờ worker xử lý.";
    case "running":
      return "LangGraph đang phân tích mục này. Kết quả sẽ xuất hiện khi hoàn tất.";
    case "waiting_approval":
      return "Agent đã hoàn tất phân tích. Hãy xem kết quả và quyết định giữ lại hay từ chối.";
    case "completed":
      return "Công việc đã hoàn tất và quyết định của bạn đã được lưu.";
    case "error":
      return "Worker không thể hoàn tất công việc này. Xem lỗi bên dưới rồi thử lại.";
    case "cancelled":
      return "Công việc đã được hủy trước khi hoàn tất.";
    case "rejected":
      return "Bạn đã từ chối kết quả của công việc này.";
  }
}

export function mapTask(view: TaskView | TaskDetailView): Task {
  const status = mapState(view.state);
  const analysis = view.analysis ?? null;
  const job = view.job ?? null;
  const history = "history" in view ? (view.history ?? []) : [];
  const steps = history.length
    ? history.map((item) => stateLabels[item.state ?? ""] ?? item.state ?? item.type)
    : [stateLabels[view.state] ?? view.state];

  let result = analysis?.summary ?? defaultResult(status);
  if (analysis?.suggested_action) result += ` ${analysis.suggested_action}`;
  if (status === "error" && job?.last_error) {
    result += ` Mã lỗi: ${job.last_error}.`;
  }

  return {
    id: view.id,
    title: view.title,
    agentId: (view.agent as AgentId) ?? "supervisor",
    status,
    result,
    createdAt: view.created_at,
    updatedAt: view.updated_at,
    steps,
    source: view.source,
    demo: analysis?.provenance?.startsWith("fixture:") ?? view.source === "workspace",
    analysis,
    job,
  };
}
