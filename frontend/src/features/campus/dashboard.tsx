import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Sparkles,
  Mail,
  ScanLine,
  BriefcaseBusiness,
  CalendarDays,
  SlidersHorizontal,
  Newspaper,
  ListTodo,
  Building2,
  Bell,
  Target,
  Check,
  GraduationCap,
  Radio,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useCampus } from "./store";
import { AgentAvatar, AgentDialog, Pill, SectionTitle, DemoNote } from "./shared";
import { statusMeta } from "./task";
import { type AgentId } from "./model";

export function Dashboard() {
  const { t, profile, items, deadlines, tasks, runTask, toggleDeadline, modeLabel, isLive } =
    useCampus();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<AgentId | null>(null);
  const [custom, setCustom] = useState(false);
  const [showOffice, setShowOffice] = useState(true);
  const [showFocus, setShowFocus] = useState(true);
  const importantCount = items.filter((i) => !i.read && i.important && !i.archived).length;
  const openDeadlines = deadlines.filter((d) => !d.done).length;
  const stats = [
    {
      label: t("Email quan trọng", "Important emails"),
      value: importantCount,
      detail: t("Cần bạn xem qua", "Need your attention"),
      icon: Mail,
      tone: "blue",
      to: "/inbox" as const,
    },
    {
      label: t("Deadline sắp tới", "Upcoming deadlines"),
      value: openDeadlines,
      detail: t("Chưa hoàn thành", "Not completed"),
      icon: CalendarDays,
      tone: "pink",
      to: "/planner" as const,
    },
    {
      label: t("Thông báo mới", "New announcements"),
      value: items.filter((i) => i.source.includes("HCMUS")).length,
      detail: t("Từ trường & khoa · Demo", "University & faculty · Demo"),
      icon: Newspaper,
      tone: "violet",
      to: "/feed" as const,
    },
    {
      label: t("Cơ hội phù hợp", "Career matches"),
      value: "—",
      detail: t("Chưa kết nối nguồn việc làm", "Job sources not connected"),
      icon: BriefcaseBusiness,
      tone: "green",
      to: "/career" as const,
    },
    {
      label: t("Công việc AI", "AI tasks"),
      value: tasks.length,
      detail: isLive
        ? t("Đồng bộ từ máy chủ", "Synced from the server")
        : t("Trong phiên mô phỏng này", "In this demo session"),
      icon: ListTodo,
      tone: "amber",
      to: "/workspace" as const,
    },
  ];
  return (
    <>
      <div className="page-heading dashboard-heading">
        <div>
          <h1>{t("Tổng quan hôm nay", "Today’s overview")}</h1>
          <p>
            {t("Chào", "Hi")} {profile.name}.{" "}
            {t(
              "Xem thông báo và các hạn nộp sắp tới.",
              "Review announcements and upcoming deadlines.",
            )}
          </p>
        </div>
        <div className="heading-actions">
          <Button variant="outline" size="sm" onClick={() => setCustom(true)}>
            <SlidersHorizontal className="size-3.5" />
            {t("Tùy chỉnh", "Customize")}
          </Button>
        </div>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <SectionTitle
            icon={<Bell />}
            title={t("Thông báo đáng chú ý", "Important announcements")}
            action={t("Xem tất cả", "View all")}
            onAction={() => navigate({ to: "/feed" })}
          />
          <div className="announcements-list">
            {items
              .filter((i) => i.source.includes("HCMUS"))
              .slice(0, 3)
              .map((item, i) => (
                <div className="announcement-row" key={item.id}>
                  <span className={`announcement-icon pill ${["blue", "amber", "violet"][i]}`}>
                    <GraduationCap />
                  </span>
                  <div>
                    <Link to="/feed">
                      <h3>{item.title}</h3>
                    </Link>
                    <div className="announcement-meta">
                      <Pill tone={i === 0 ? "blue" : i === 1 ? "amber" : "violet"}>
                        {item.category}
                      </Pill>
                      <span>{item.source}</span>
                      <span>·</span>
                      <span>{item.date}</span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </section>
        <section className="panel dashboard-deadlines">
          <SectionTitle
            icon={<CalendarDays />}
            title={t("Deadline sắp tới", "Upcoming deadlines")}
            action={t("Xem lịch", "View calendar")}
            onAction={() => navigate({ to: "/planner" })}
          />
          <div className="deadline-list">
            {deadlines.slice(0, 3).map((d) => (
              <div className="deadline-row" key={d.id}>
                <div className={`date-tile ${d.priority}`}>
                  <strong>{d.day}</strong>
                  <span>{d.month}</span>
                </div>
                <div className={`deadline-copy ${d.done ? "done" : ""}`}>
                  <h3>{d.title}</h3>
                  <p>{d.course}</p>
                  <Pill tone={d.done ? "green" : d.priority === "high" ? "pink" : "neutral"}>
                    {d.done ? t("Hoàn thành", "Completed") : t("Chưa hoàn thành", "Open")}
                  </Pill>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6 text-muted-foreground"
                  aria-label={`Hoàn thành ${d.title}`}
                  aria-pressed={d.done}
                  onClick={() => toggleDeadline(d.id)}
                >
                  {d.done ? (
                    <Check className="size-3.5" />
                  ) : (
                    <span className="size-3.5 border rounded-full" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        </section>
        {showFocus && (
          <section className="dashboard-focus">
            <h2>
              <Target />
              {t("Tập trung hôm nay", "Your focus today")}
            </h2>
            <p>
              {t(
                "Dành 90 phút cho đồ án Machine Learning. Một phiên tập trung nhỏ hôm nay sẽ giúp bạn nhẹ nhàng hơn trước deadline.",
                "Spend 90 minutes on your Machine Learning project. A focused session today will make your deadline feel lighter.",
              )}
            </p>
            <Link to="/planner">
              {t("Xem kế hoạch của tôi", "View my plan")}
              <ArrowRight className="size-3" />
            </Link>
          </section>
        )}
        <section className="panel">
          <SectionTitle
            icon={<Radio />}
            title={t("Hoạt động đội ngũ AI", "AI team activity")}
            action={t("Chi tiết", "Details")}
            onAction={() => navigate({ to: "/workspace" })}
          />
          <div className="activity-list">
            {tasks.length > 0
              ? tasks.slice(0, 3).map((task) => (
                  <div className="activity-row" key={task.id}>
                    <AgentAvatar id={task.agentId} />
                    <div>
                      <h3>{task.title}</h3>
                      <p>{t(statusMeta[task.status].vi, statusMeta[task.status].en)}</p>
                    </div>
                    <Pill>{modeLabel}</Pill>
                  </div>
                ))
              : (["supervisor", "mail", "academic"] as const).map((id, i) => (
                  <div className="activity-row" key={id}>
                    <AgentAvatar id={id} />
                    <div>
                      <h3>
                        {["Flow", "Milo", "Nova"][i]}{" "}
                        <span className="text-muted-foreground font-normal">
                          · {t("Sẵn sàng", "Ready")}
                        </span>
                      </h3>
                      <p>
                        {
                          [
                            t("Đang chờ yêu cầu của bạn", "Waiting for your request"),
                            t("Chưa kết nối Gmail", "Gmail not connected"),
                            t("Dữ liệu thông báo minh họa", "Sample announcement data"),
                          ][i]
                        }
                      </p>
                    </div>
                    <time>Demo</time>
                  </div>
                ))}
          </div>
        </section>
      </div>
      <section className="briefing">
        <div className="briefing-header">
          <h2 className="briefing-title">
            <Sparkles aria-hidden="true" />{" "}
            {t("Thao tác nhanh với Flow AI", "Quick actions with Flow AI")}
          </h2>
          <Pill>{modeLabel}</Pill>
        </div>
        <div className="briefing-actions">
          <Button onClick={() => runTask("Kiểm tra email học vụ hôm nay")}>
            <Mail /> {t("Kiểm tra email", "Check email")}
          </Button>
          <Button variant="outline" onClick={() => runTask("Quét thông báo quan trọng của khoa")}>
            <ScanLine /> {t("Quét thông báo", "Scan announcements")}
          </Button>
          <Button variant="outline" onClick={() => navigate({ to: "/career" })}>
            <BriefcaseBusiness /> {t("Tìm thực tập", "Find internships")}
          </Button>
          <Button variant="outline" onClick={() => navigate({ to: "/workspace" })}>
            <Sparkles /> {t("Hỏi AI", "Ask AI")}
          </Button>
        </div>
      </section>
      <div className="stats-grid">
        {stats.map((s) => (
          <Link to={s.to} className="stat-card" key={s.label}>
            <div className="stat-top">
              <span>{s.label}</span>
              <span className={`stat-icon pill ${s.tone}`}>
                <s.icon />
              </span>
            </div>
            <div className="stat-number">{s.value}</div>
            <div className="stat-detail">{s.detail}</div>
          </Link>
        ))}
      </div>
      {showOffice && (
        <section className="panel">
          <SectionTitle
            icon={<Building2 />}
            title={t("Văn phòng AI của bạn", "Your AI office")}
            action={t("Vào văn phòng", "Enter office")}
            onAction={() => navigate({ to: "/office" })}
          />
          <div className="dashboard-agents">
            {(["supervisor", "mail", "academic"] as const).map((id, i) => (
              <Button variant="outline" key={id} onClick={() => setAgent(id)}>
                <AgentAvatar id={id} size="small" />
                {["Flow", "Milo", "Nova"][i]}
              </Button>
            ))}
          </div>
        </section>
      )}
      <div className="bottom-note">
        <DemoNote />
        <span>
          CampusFlow AI Office ·{" "}
          {t("Học tập có định hướng, mỗi ngày.", "Learn with purpose, every day.")}
        </span>
      </div>
      <AgentDialog id={agent} onClose={() => setAgent(null)} />
      <Dialog open={custom} onOpenChange={setCustom}>
        <DialogContent>
          <DialogTitle>{t("Tùy chỉnh tổng quan", "Customize overview")}</DialogTitle>
          <DialogDescription>
            {t(
              "Chọn nội dung cho không gian cá nhân trong phiên demo.",
              "Choose sections for this demo session.",
            )}
          </DialogDescription>
          <label className="flex items-center gap-3 py-3">
            <input
              type="checkbox"
              checked={showOffice}
              onChange={(e) => setShowOffice(e.target.checked)}
            />
            {t("Văn phòng AI", "AI Office")}
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={showFocus}
              onChange={(e) => setShowFocus(e.target.checked)}
            />
            {t("Tập trung hôm nay", "Today’s focus")}
          </label>
          <Button onClick={() => setCustom(false)}>{t("Hoàn tất", "Done")}</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
