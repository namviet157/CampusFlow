import { useState } from "react";
import {
  Workflow,
  Mail,
  Newspaper,
  Sparkles,
  Play,
  Settings2,
  Clock3,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useCampus } from "./store";
import { PageHeading, Pill, DemoNote } from "./shared";
const workflows = [
  {
    id: "WF-01",
    name: "Student Gmail Monitor",
    vi: "Phân loại email học vụ và trích xuất những điều bạn cần biết.",
    en: "Categorize academic emails and extract what matters.",
    trigger: "Gmail / schedule",
    icon: Mail,
  },
  {
    id: "WF-02",
    name: "University Announcement Monitor",
    vi: "Theo dõi thông báo mới từ các website của trường và khoa.",
    en: "Monitor new announcements from university and faculty websites.",
    trigger: "Schedule",
    icon: Newspaper,
  },
  {
    id: "WF-03",
    name: "AI Task Dispatcher",
    vi: "Điều phối yêu cầu đến đúng trợ lý và tổng hợp kết quả.",
    en: "Route requests to the right agent and combine their results.",
    trigger: "Manual / API",
    icon: Sparkles,
  },
  {
    id: "WF-04",
    name: "Daily AI Briefing",
    vi: "Tổng hợp bản tin cá nhân về email, thông báo và deadline.",
    en: "Create a daily briefing from emails, announcements and deadlines.",
    trigger: "Schedule · 07:00",
    icon: Clock3,
  },
];
export function Automations() {
  const { t, runTask, tasks } = useCampus();
  const [enabled, setEnabled] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [schedule, setSchedule] = useState("07:00");
  const [history, setHistory] = useState(false);
  return (
    <>
      <PageHeading
        title={t("Tự động hóa", "Automations")}
        description={t(
          "Để những việc lặp lại trở nên nhẹ nhàng hơn.",
          "Make repetitive work a little lighter.",
        )}
      >
        <Pill tone="amber">n8n · {t("Chưa kết nối", "Not connected")}</Pill>
      </PageHeading>
      <div className="workflow-grid">
        {workflows.map((w) => (
          <section className="panel workflow-card" key={w.id}>
            <div className="flex items-center justify-between">
              <span className="agent-avatar violet">
                <w.icon />
              </span>
              <div className="flex items-center gap-3">
                <Pill>{w.id}</Pill>
                <Switch
                  checked={enabled.includes(w.id)}
                  onCheckedChange={(v) => {
                    setEnabled(v ? [...enabled, w.id] : enabled.filter((id) => id !== w.id));
                    toast.info("Chỉ thay đổi cấu hình demo. Không có lịch chạy thật.");
                  }}
                  aria-label={`Bật ${w.name}`}
                />
              </div>
            </div>
            <h2>{w.name}</h2>
            <p>{t(w.vi, w.en)}</p>
            <div className="workflow-meta">
              <div>
                <span>{t("Kích hoạt", "Trigger")}</span>
                <strong className="font-medium">{w.trigger}</strong>
              </div>
              <div>
                <span>{t("Trạng thái", "Status")}</span>
                <Pill tone={enabled.includes(w.id) ? "violet" : "neutral"}>
                  {enabled.includes(w.id)
                    ? t("Bật cấu hình demo", "Enabled in demo")
                    : t("Chưa bật", "Disabled")}
                </Pill>
              </div>
              <div>
                <span>{t("Thực thi thật gần nhất", "Last real execution")}</span>
                <span>—</span>
              </div>
              <div>
                <span>{t("Kết nối", "Connection")}</span>
                <Pill tone="amber">{t("Chưa cấu hình", "Not configured")}</Pill>
              </div>
            </div>
            <div className="workflow-controls">
              <Button
                variant="outline"
                size="sm"
                onClick={() => runTask(`[${w.id}] Mô phỏng ${w.name}`)}
              >
                <Play />
                {t("Chạy mô phỏng", "Simulate")}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Cấu hình ${w.name}`}
                title="Cấu hình"
                onClick={() => {
                  setSelected(w.id);
                  setHistory(false);
                }}
              >
                <Settings2 />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Lịch sử ${w.name}`}
                title="Lịch sử"
                onClick={() => {
                  setSelected(w.id);
                  setHistory(true);
                }}
              >
                <History />
              </Button>
            </div>
          </section>
        ))}
      </div>
      <div className="mt-5">
        <DemoNote />
      </div>
      <p className="initial-note mt-3">
        {t(
          "n8n đảm nhiệm lịch chạy và tích hợp; FastAPI quản lý trạng thái và phê duyệt; LangGraph điều phối AI. Không có khóa hay webhook đặc quyền trong trình duyệt.",
          "n8n handles scheduling and integrations; FastAPI manages state and approvals; LangGraph coordinates AI. No credentials or privileged webhooks are exposed in the browser.",
        )}
      </p>
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(v) => {
          if (!v) setSelected(null);
        }}
      >
        <DialogContent>
          <DialogTitle>
            {history
              ? t("Lịch sử mô phỏng", "Simulation history")
              : t("Cấu hình workflow", "Workflow configuration")}{" "}
            · {selected}
          </DialogTitle>
          <DialogDescription>
            {t(
              "Chế độ demo. Không gọi n8n hoặc tạo lịch chạy thật.",
              "Demo mode. No n8n calls or actual scheduled runs.",
            )}
          </DialogDescription>
          {history ? (
            <div>
              {tasks.filter((task) => task.title.includes(selected ?? "none")).length === 0 ? (
                <p className="initial-note py-5">
                  {t("Chưa có lượt mô phỏng.", "No simulation runs yet.")}
                </p>
              ) : (
                tasks
                  .filter((task) => task.title.includes(selected ?? "none"))
                  .map((task) => (
                    <div key={task.id} className="task-history">
                      <strong>{task.title}</strong>
                      <p>{task.result}</p>
                    </div>
                  ))
              )}
            </div>
          ) : (
            <>
              <label className="form-field">
                {t("Giờ chạy theo lịch · Cấu hình demo", "Scheduled time · Demo configuration")}
                <input
                  className="form-input"
                  type="time"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                />
              </label>
              <Button
                onClick={() => {
                  toast.success(
                    "Đã lưu giờ chạy trong cấu hình demo; chưa thiết lập lịch bên ngoài.",
                  );
                  setSelected(null);
                }}
              >
                {t("Lưu cấu hình demo", "Save demo configuration")}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
