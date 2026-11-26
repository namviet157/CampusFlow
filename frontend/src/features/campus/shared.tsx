import { Bot, ArrowUpRight, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { agents, type AgentId } from "./model";
import { statusMeta } from "./task";
import { useCampus } from "./store";
import { useId, useState, type ReactNode } from "react";

export function OfficeFloorPlan() {
  const titleId = useId();
  const { t } = useCampus();
  return (
    <svg className="office-floor-plan" viewBox="0 0 900 520" role="img" aria-labelledby={titleId}>
      <title id={titleId}>{t(
        "Sơ đồ văn phòng 2D: Milo xử lý thư, Nova học vụ và Flow điều phối",
        "2D office plan: Milo handles mail, Nova academics, and Flow coordinates",
      )}</title>
      <rect width="900" height="520" fill="#FFFDF5" />
      <rect x="38" y="38" width="830" height="450" rx="24" fill="#E2E8F0" />
      <rect x="32" y="32" width="830" height="450" rx="24" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
      <path d="M280 228q156-24 270 164m174-238q-84 130-174 238" fill="none" stroke="#C4B5FD" strokeWidth="3" strokeDasharray="8 10" />
      <rect x="824" y="64" width="24" height="80" rx="12" fill="#8B5CF6" />
      <rect x="824" y="168" width="24" height="80" rx="12" fill="#F472B6" />
      <rect x="824" y="272" width="24" height="80" rx="12" fill="#FBBF24" />
      <rect x="80" y="80" width="112" height="16" rx="8" fill="#E2E8F0" />
      <rect x="80" y="108" width="72" height="10" rx="5" fill="#E2E8F0" />
      <rect x="108" y="178" width="224" height="104" rx="24" fill="#EDE9FE" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="132" y="198" width="108" height="60" rx="12" fill="#8B5CF6" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="146" y="210" width="80" height="36" rx="4" fill="#FFFFFF" />
      <path d="m146 210 40 22 40-22" fill="none" stroke="#6D28D9" strokeWidth="4" />
      <circle cx="280" cy="228" r="24" fill="#F472B6" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="552" y="102" width="224" height="104" rx="24" fill="#D1FAE5" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="576" y="124" width="108" height="60" rx="12" fill="#34D399" stroke="#1E293B" strokeWidth="2.5" />
      <path d="M598 138h28v32h-28zm32 0h28v32h-28z" fill="#FFFFFF" />
      <circle cx="724" cy="154" r="24" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="356" y="340" width="248" height="104" rx="24" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="380" y="362" width="108" height="60" rx="12" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="434" cy="392" r="18" fill="#FFFFFF" />
      <path d="M424 392h20m-10-10v20" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
      <circle cx="550" cy="392" r="24" fill="#8B5CF6" stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="172" cy="396" r="48" fill="#34D399" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="148" y="372" width="48" height="48" rx="6" fill="#FFFFFF" />
      <circle cx="740" cy="412" r="32" fill="#F472B6" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="724" y="396" width="32" height="32" rx="4" fill="#FFFFFF" />
      <path d="m402 112 24 40h-48z" fill="#F472B6" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="436" cy="248" r="12" fill="#FBBF24" />
      <path d="M658 304q8-16 16 0t16 0" fill="none" stroke="#8B5CF6" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
export function AgentAvatar({
  id,
  size = "normal",
}: {
  id: AgentId;
  size?: "normal" | "small" | "large";
}) {
  const agent = agents.find((a) => a.id === id);
  return (
    <span className={`agent-avatar ${agent?.tone ?? "violet"} ${size}`}>
      <Bot />
    </span>
  );
}
export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}
export function SectionTitle({
  icon,
  title,
  action,
  onAction,
}: {
  icon?: ReactNode;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-title">
      <h2>
        {icon}
        {title}
      </h2>
      {action && (
        <Button variant="ghost" size="sm" onClick={onAction}>
          {action}
          <ArrowUpRight className="size-3.5" />
        </Button>
      )}
    </div>
  );
}
export function PageHeading({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  );
}
export function AgentDialog({ id, onClose }: { id: AgentId | null; onClose: () => void }) {
  const { tasks, runTask, t, modeLabel } = useCampus();
  const [input, setInput] = useState("");
  const agent = agents.find((a) => a.id === id);
  return (
    <Dialog
      open={Boolean(id)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogTitle className="flex items-center gap-3">
          {agent && <AgentAvatar id={agent.id} />} {agent?.name}{" "}
          <span className="text-sm font-normal text-muted-foreground">{agent?.english}</span>
        </DialogTitle>
        <DialogDescription>
          {agent?.role} ·{" "}
          {agent?.enabled ? modeLabel : t("Đang lên kế hoạch", "Planned")}
        </DialogDescription>
        <div className="agent-details">
          <h3>{t("Năng lực", "Capabilities")}</h3>
          <p>
            {id === "mail"
              ? "Phân loại email, tóm tắt nội dung và tìm deadline."
              : id === "academic"
                ? "Tổng hợp thông báo đại học, học bổng và sự kiện."
                : "Điều phối trợ lý và tổng hợp thông tin theo yêu cầu."}
          </p>
          <h3>{t("Lịch sử công việc", "Task history")}</h3>
          {tasks.filter((task) => task.agentId === id).length === 0 ? (
            <p>
              {t("Chưa có công việc nào.", "No tasks yet.")}
            </p>
          ) : (
            tasks
              .filter((task) => task.agentId === id)
              .map((task) => (
                <div className="task-history" key={task.id}>
                  <strong>{task.title}</strong>
                  <Pill tone={statusMeta[task.status].tone}>
                    {t(statusMeta[task.status].vi, statusMeta[task.status].en)}
                  </Pill>
                  <p>{task.result}</p>
                </div>
              ))
          )}
        </div>
        {agent?.enabled ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              runTask(input);
              setInput("");
            }}
          >
            <input
              className="form-input flex-1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("Giao một công việc…", "Assign a task…")}
              aria-label="Công việc cho trợ lý"
            />
            <Button type="submit">
              <Sparkles />
              {t("Giao việc", "Assign")}
            </Button>
          </form>
        ) : (
          <Pill>{t("Trợ lý này chưa khả dụng", "This agent is not available yet")}</Pill>
        )}
      </DialogContent>
    </Dialog>
  );
}
export function Empty({
  title,
  detail,
  icon,
}: {
  title: string;
  detail: string;
  icon?: ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon ?? <Sparkles />}
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}
export function DemoNote() {
  const { t, isLive } = useCampus();
  return (
    <span className="demo-note">
      <span className={`status-dot ${isLive ? "green-dot" : "amber-dot"}`} />
      {isLive
        ? t(
            "Máy chủ đã kết nối · Gmail và dịch vụ ngoài vẫn tắt",
            "Server connected · Gmail and external services stay disabled",
          )
        : t(
            "Dữ liệu minh họa · Chưa kết nối dịch vụ bên ngoài",
            "Demo data · External services not connected",
          )}
    </span>
  );
}
