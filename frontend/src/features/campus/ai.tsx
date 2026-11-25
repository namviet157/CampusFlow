import { useState } from "react";
import {
  Building2,
  Sparkles,
  Send,
  Check,
  Clock3,
  ChevronDown,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCampus } from "./store";
import { agents, type AgentId } from "./model";
import { PageHeading, Pill, AgentAvatar, AgentDialog, SectionTitle, DemoNote, OfficeFloorPlan } from "./shared";
export function Office() {
  const { t, tasks } = useCampus();
  const [selected, setSelected] = useState<AgentId | null>(null);
  return (
    <>
      <PageHeading
        title={t("Văn phòng AI", "AI Office")}
        description={t(
          "Đội ngũ của bạn. Không gian của bạn. Cùng nhau tiến về phía trước.",
          "Your team. Your space. Moving forward together.",
        )}
      >
        <Pill tone="green">3 {t("trợ lý mô phỏng", "demo agents")}</Pill>
        <Pill>Demo</Pill>
      </PageHeading>
      <div className="office-layout">
        <section className="panel">
          <div className="office-preview office-full">
            <OfficeFloorPlan />
            {(["mail", "academic", "supervisor"] as const).map((id) => {
              const a = agents.find((a) => a.id === id);
              const task = tasks.find((task) => task.agentId === id);
              return (
                <Button
                  key={id}
                  variant="outline"
                  className={`office-agent-tag tag-${id}`}
                  onClick={() => setSelected(id)}
                >
                  <span className="status-dot" />
                  {a?.name}
                  <span className="text-muted-foreground">
                    · {task ? t("Có kết quả", "Has result") : t("Sẵn sàng", "Ready")}
                  </span>
                </Button>
              );
            })}
          </div>
          <div className="office-footer">
            <DemoNote />
            <span>{t("Phiên cá nhân", "Personal session")}</span>
          </div>
          <div className="office-planned">
            {agents
              .filter((a) => !a.enabled)
              .map((a) => (
                <Pill key={a.id}>
                  {a.name} · {t("Sắp có", "Planned")}
                </Pill>
              ))}
          </div>
        </section>
        <div className="agent-roster">
          {agents.map((a) => {
            const task = tasks.find((task) => task.agentId === a.id);
            return (
              <Button
                variant="ghost"
                className="roster-item"
                key={a.id}
                onClick={() => setSelected(a.id)}
              >
                <AgentAvatar id={a.id} />
                <div>
                  <strong>{a.name}</strong>
                  <small>{t(a.role, a.english)}</small>
                  <div className="agent-task-status">
                    {!a.enabled
                      ? t("Đang lên kế hoạch", "Planned")
                      : task
                        ? task.status === "completed"
                          ? t("Hoàn tất mô phỏng", "Simulation complete")
                          : t("Cần phê duyệt", "Approval needed")
                        : t("Chờ công việc · Demo", "Awaiting task · Demo")}
                  </div>
                </div>
              </Button>
            );
          })}
        </div>
      </div>
      <AgentDialog id={selected} onClose={() => setSelected(null)} />
    </>
  );
}
const prompts = [
  "Kiểm tra email học vụ hôm nay.",
  "Tìm những thông báo quan trọng của khoa.",
  "Tổng hợp các deadline trong tuần.",
];
export function Workspace() {
  const { t, tasks, runTask, approveTask } = useCampus();
  const [input, setInput] = useState("");
  const [agent, setAgent] = useState<AgentId | null>(null);
  return (
    <>
      <PageHeading
        title="AI Workspace"
        description={t(
          "Bớt việc vụn vặt. Thêm thời gian cho những điều quan trọng.",
          "Less busywork. More time for what matters.",
        )}
      >
        <Pill tone="violet">
          <Sparkles className="size-3" />
          {t("Chế độ mô phỏng", "Simulation mode")}
        </Pill>
      </PageHeading>
      <div className="chat-layout">
        <section className="panel chat-main">
          <div className="chat-messages">
            <div className="chat-intro">
              <AgentAvatar id="supervisor" size="large" />
              <div>
                <h2>
                  {t("Xin chào, mình là Flow", "Hi, I’m Flow")} <span>✦</span>
                </h2>
                <p>{t("Bạn cần hỗ trợ điều gì hôm nay?", "What can I help you with today?")}</p>
              </div>
            </div>
            {tasks.length === 0 && (
              <div className="chat-bubble">
                <Pill>Demo</Pill>
                <p>
                  {t(
                    "Mình có thể tổng hợp email, thông báo và deadline từ dữ liệu mẫu. Các kết quả là mô phỏng, không truy cập dịch vụ thật. Hãy chọn một yêu cầu bên cạnh hoặc viết yêu cầu của bạn.",
                    "I can summarize emails, announcements and deadlines from sample data. Results are simulations, with no access to real services. Choose a suggestion or write your request.",
                  )}
                </p>
              </div>
            )}
            {[...tasks].reverse().map((task) => (
              <div key={task.id}>
                <div className="chat-bubble user">
                  <p>{task.title}</p>
                </div>
                <div className="chat-bubble">
                  <div className="flex items-center gap-2 mb-3">
                    <AgentAvatar id={task.agentId} size="small" />
                    <strong className="text-xs">
                      {agents.find((a) => a.id === task.agentId)?.name}
                    </strong>
                    <Pill
                      tone={
                        task.status === "completed"
                          ? "green"
                          : task.status === "error"
                            ? "pink"
                            : "amber"
                      }
                    >
                      {task.status === "completed"
                        ? t("Hoàn tất mô phỏng", "Simulation complete")
                        : task.status === "error"
                          ? t("Chưa kết nối", "Not connected")
                          : t("Cần phê duyệt", "Approval required")}
                    </Pill>
                  </div>
                  <p>{task.result}</p>
                  <details>
                    <summary>
                      {t("Chi tiết thực thi mô phỏng", "Simulation execution details")}
                    </summary>
                    <ol className="list-decimal pl-4 mt-2">
                      {task.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                    <p className="mt-3">
                      {t(
                        "Nguồn: fixtures nội bộ · Không gọi công cụ bên ngoài",
                        "Sources: internal fixtures · No external tools called",
                      )}
                    </p>
                    <p>ID: {task.id}</p>
                  </details>
                  {task.status === "waiting_approval" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => approveTask(task.id)}
                    >
                      <ShieldCheck />
                      {t("Phê duyệt mô phỏng", "Approve simulation")}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <form
            className="chat-composer"
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              runTask(input.trim());
              setInput("");
            }}
          >
            <input
              className="form-input"
              aria-label="Yêu cầu AI"
              placeholder={t("Giao một việc cho đội ngũ AI…", "Assign a task to your AI team…")}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button type="submit" disabled={!input.trim()} aria-label="Gửi yêu cầu AI">
              <Send />
            </Button>
          </form>
        </section>
        <div>
          <section className="panel">
            <SectionTitle
              title={t("Bắt đầu với một ý tưởng", "Start with an idea")}
              icon={<Sparkles />}
            />
            {prompts.map((prompt, i) => (
              <Button
                variant="ghost"
                className="quick-prompt"
                key={prompt}
                onClick={() => runTask(prompt)}
              >
                <Sparkles className="size-3.5 text-primary" />
                {t(
                  prompt,
                  [
                    "Check academic emails today.",
                    "Find important faculty announcements.",
                    "Summarize this week’s deadlines.",
                  ][i] ?? prompt,
                )}
              </Button>
            ))}
          </section>
          <section className="panel panel-gap">
            <SectionTitle title={t("Đội ngũ của bạn", "Your team")} />
            {agents
              .filter((a) => a.enabled)
              .map((a) => (
                <Button
                  variant="ghost"
                  className="quick-prompt"
                  key={a.id}
                  onClick={() => setAgent(a.id)}
                >
                  <AgentAvatar id={a.id} />
                  <span>
                    <strong>{a.name}</strong>
                    <span className="block text-[9px] text-muted-foreground">
                      {t(a.role, a.english)}
                    </span>
                  </span>
                </Button>
              ))}
          </section>
          <p className="initial-note mt-5">
            {t(
              "Chưa có AI hay workflow thật được thực thi. Lịch sử đồng bộ với Tổng quan và Văn phòng AI trong phiên này.",
              "No real AI or workflows execute. History is shared with Overview and AI Office in this session.",
            )}
          </p>
        </div>
      </div>
      <AgentDialog id={agent} onClose={() => setAgent(null)} />
    </>
  );
}
