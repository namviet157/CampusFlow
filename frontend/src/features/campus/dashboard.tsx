import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Sparkles,
  Mail,
  ScanLine,
  BriefcaseBusiness,
  CalendarDays,
  SlidersHorizontal,
  ArrowUpRight,
  Clock3,
  Newspaper,
  ListTodo,
  TrendingUp,
  Building2,
  Bell,
  Target,
  ChevronRight,
  Check,
  GraduationCap,
  Radio,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useCampus } from "./store";
import { AgentAvatar, AgentDialog, Pill, SectionTitle, DemoNote, OfficeFloorPlan } from "./shared";
import { statusMeta } from "./task";
import { type AgentId } from "./model";

function BriefingArtwork() {
  return (
    <div className="briefing-art" aria-hidden="true">
      <div className="art-blob" />
      <svg viewBox="0 0 320 320" focusable="false">
        <g transform="rotate(9 184 112)">
          <rect x="132" y="56" width="116" height="132" rx="16" fill="#1E293B" />
          <rect x="126" y="50" width="116" height="132" rx="16" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="126" y="50" width="116" height="34" rx="16" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M150 104h67m-67 18h48m-48 18h56" fill="none" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          <path d="M151 40v21m65-21v21" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
        </g>
        <g transform="rotate(-8 146 178)">
          <rect x="52" y="124" width="198" height="130" rx="18" fill="#1E293B" />
          <rect x="46" y="118" width="198" height="130" rx="18" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <path d="m48 134 97 63 97-63" fill="#F472B6" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="m48 232 65-55m129 55-65-55" fill="none" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="145" cy="196" r="18" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.5" />
          <path d="m138 196 5 5 10-11" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <circle cx="67" cy="264" r="32" fill="#1E293B" />
        <circle cx="62" cy="259" r="32" fill="#34D399" stroke="#1E293B" strokeWidth="2.5" />
        <path d="m47 259 10 10 20-22" fill="none" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m36 79 30-16 30 16-30 16z" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M46 85v16q20 15 40 0V85m10-6v25" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="m270 38 22 40-45-3z" fill="#F472B6" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M262 249q12-24 24 0t24 0" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="273" cy="179" r="11" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.5" />
        <path d="M20 171h14m-7-7v14" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function Dashboard() {
  const { t, profile, items, deadlines, tasks, runTask, toggleDeadline, modeLabel, isLive } =
    useCampus();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<AgentId | null>(null);
  const [custom, setCustom] = useState(false);
  const [showOffice, setShowOffice] = useState(true);
  const [showFocus, setShowFocus] = useState(true);
  const stats = [
    {
      label: t("Email quan trọng", "Important emails"),
      value: items.filter((i) => !i.read && i.important && !i.archived).length,
      detail: t("Cần bạn xem qua", "Need your attention"),
      icon: Mail,
      tone: "blue",
      to: "/inbox" as const,
    },
    {
      label: t("Deadline sắp tới", "Upcoming deadlines"),
      value: deadlines.filter((d) => !d.done).length,
      detail: t("Trong 7 ngày tới · Demo", "Next 7 days · Demo"),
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
          <h1>
            {t("Chào buổi sáng", "Good morning")}, {profile.name}{" "}
            <span className="welcome-wave">👋</span>
          </h1>
          <p>
            {t(
              "Một ngày mới, một bước tiến mới. Đội ngũ AI của bạn đã sẵn sàng.",
              "A new day, a new step forward. Your AI team is ready.",
            )}
          </p>
        </div>
        <div className="heading-actions">
          <span className="date-label">
            <CalendarDays className="size-3.5" />
            {t("Thứ Ba, 24 tháng 11, 2026", "Tuesday, November 24, 2026")}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="text-[10px]"
            onClick={() => setCustom(true)}
          >
            <SlidersHorizontal className="size-3.5" />
            {t("Tùy chỉnh", "Customize")}
          </Button>
        </div>
      </div>
      <section className="briefing">
        <div className="briefing-copy">
          <div className="briefing-header">
            <h2 className="briefing-title">
              <span className="briefing-title-icon">
                <Sparkles aria-hidden="true" />
              </span>
              {t("Bản tin hôm nay của bạn", "Your daily briefing")}
            </h2>
            <Pill tone="violet">
              Flow AI <span className="demo-tag">Demo</span>
            </Pill>
          </div>
          <p>
            {t("Bạn có", "You have")}{" "}
            <strong>
              {items.filter((i) => i.important && !i.read).length}{" "}
              {t("email quan trọng", "important emails")}
            </strong>{" "}
            {t("cần xem và", "to review and")}{" "}
            <strong>
              {deadlines.filter((d) => !d.done).length}{" "}
              {t("deadline trong tuần này", "deadlines this week")}
            </strong>
            .{" "}
            {t(
              "Ưu tiên hoàn thành báo cáo đồ án Machine Learning trước thứ Năm. Đừng bỏ lỡ",
              "Prioritize your Machine Learning report before Thursday. Don’t miss",
            )}{" "}
            <strong>{t("thông báo đăng ký học phần", "course registration")}</strong>{" "}
            {t("từ Phòng Đào tạo nhé!", "from the Academic Office!")}{" "}
            <span className="opacity-65">{t("(Nội dung minh họa)", "(Demo content)")}</span>
          </p>
          <div className="briefing-actions">
            <Button onClick={() => runTask("Kiểm tra email học vụ hôm nay")}>
              <Mail />
              {t("Kiểm tra email", "Check email")}
            </Button>
            <Button variant="outline" onClick={() => runTask("Quét thông báo quan trọng của khoa")}>
              <ScanLine />
              {t("Quét thông báo", "Scan announcements")}
            </Button>
            <Button variant="outline" onClick={() => navigate({ to: "/career" })}>
              <BriefcaseBusiness />
              {t("Tìm thực tập", "Find internships")}
            </Button>
            <Button variant="outline" onClick={() => navigate({ to: "/workspace" })}>
              <Sparkles />
              {t("Hỏi AI", "Ask AI")}
            </Button>
          </div>
        </div>
        <BriefingArtwork />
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
            <div className="stat-detail">
              {s.tone === "green" ? <BriefcaseBusiness /> : <TrendingUp />}
              {s.detail}
            </div>
          </Link>
        ))}
      </div>
      <div className="dashboard-grid">
        <div>
          {showOffice && (
            <section className="panel office-section">
              <SectionTitle
                icon={<Building2 />}
                title={t("Văn phòng AI của bạn", "Your AI office")}
                action={t("Vào văn phòng", "Enter office")}
                onAction={() => navigate({ to: "/office" })}
              />
              <div className="office-preview">
                <OfficeFloorPlan />
                {(["supervisor", "mail", "academic"] as const).map((id, i) => (
                  <Button
                    variant="outline"
                    key={id}
                    className={`office-agent-tag tag-${id}`}
                    onClick={() => setAgent(id)}
                  >
                    <span className="status-dot" />
                    {["Flow", "Milo", "Nova"][i]}{" "}
                    <span className="text-muted-foreground">· {modeLabel}</span>
                  </Button>
                ))}
              </div>
              <div className="office-footer">
                <div className="avatar-stack">
                  <AgentAvatar id="supervisor" size="small" />
                  <AgentAvatar id="mail" size="small" />
                  <AgentAvatar id="academic" size="small" />
                  <span>
                    {isLive
                      ? t("3 vai trò trợ lý được cấu hình", "3 configured agent roles")
                      : t("3 trợ lý sẵn sàng mô phỏng", "3 agents ready for simulation")}
                  </span>
                </div>
                <span className="flex items-center gap-1.5">
                  <span className="status-dot" />
                  {isLive ? t("Phiên máy chủ", "Server session") : t("Phiên demo", "Demo session")}
                </span>
              </div>
            </section>
          )}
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
                    <Button
                      variant="ghost"
                      size="icon"
                      className="arrow-button size-6 text-muted-foreground"
                      aria-label={`Xem ${item.title}`}
                      onClick={() => navigate({ to: "/feed" })}
                    >
                      <ArrowUpRight className="size-3.5" />
                    </Button>
                  </div>
                ))}
            </div>
          </section>
        </div>
        <div>
          <section className="panel">
            <SectionTitle
              icon={<CalendarDays />}
              title={t("Deadline sắp tới", "Upcoming deadlines")}
              action={t("Xem lịch", "View calendar")}
              onAction={() => navigate({ to: "/planner" })}
            />
            <div className="deadline-list">
              {deadlines.slice(0, 3).map((d, i) => (
                <div className="deadline-row" key={d.id}>
                  <div className={`date-tile ${d.priority}`}>
                    <strong>{d.day}</strong>
                    <span>{d.month}</span>
                  </div>
                  <div className={`deadline-copy ${d.done ? "done" : ""}`}>
                    <h3>{d.title}</h3>
                    <p>{d.course}</p>
                    <Pill
                      tone={d.done ? "green" : i === 0 ? "pink" : i === 1 ? "amber" : "neutral"}
                    >
                      {d.done
                        ? t("Hoàn thành", "Completed")
                        : i === 0
                          ? t("Còn 2 ngày", "2 days left")
                          : i === 1
                            ? t("Còn 4 ngày", "4 days left")
                            : t("Còn 6 ngày", "6 days left")}
                    </Pill>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 text-muted-foreground"
                    aria-label={`Hoàn thành ${d.title}`}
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
            <section className="focus-panel">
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
      </div>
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
