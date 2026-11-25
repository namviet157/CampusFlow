import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  BriefcaseBusiness,
  ExternalLink,
  BarChart3,
  Sparkles,
  Clock3,
  CheckCircle2,
  Inbox,
  Settings2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useCampus } from "./store";
import { agents } from "./model";
import { PageHeading, Pill, SectionTitle, Empty, DemoNote } from "./shared";
export function Planner() {
  const { deadlines, t, toggleDeadline, addDeadline } = useCampus();
  const [modal, setModal] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("2026-11-25");
  const [month, setMonth] = useState(10);
  const [year, setYear] = useState(2026);
  const [view, setView] = useState<"month" | "week">("month");
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const dayCount = new Date(year, month + 1, 0).getDate();
  const cells = Array.from(
    { length: Math.ceil((firstDay + dayCount) / 7) * 7 },
    (_, i) => i - firstDay + 1,
  );
  const changeMonth = (amount: number) => {
    const d = new Date(year, month + amount, 1);
    setMonth(d.getMonth());
    setYear(d.getFullYear());
  };
  return (
    <>
      <PageHeading
        title={t("Lịch & Deadline", "Planner & Deadlines")}
        description={t(
          "Sắp xếp hôm nay. Nhẹ nhàng ngày mai.",
          "Organize today. Breathe easier tomorrow.",
        )}
      >
        <Button size="sm" onClick={() => setModal(true)}>
          <Plus />
          {t("Thêm công việc", "Add task")}
        </Button>
      </PageHeading>
      <div className="filter-bar">
        <Button
          variant={view === "month" ? "default" : "ghost"}
          size="sm"
          onClick={() => setView("month")}
        >
          {t("Tháng", "Month")}
        </Button>
        <Button
          variant={view === "week" ? "default" : "ghost"}
          size="sm"
          onClick={() => setView("week")}
        >
          {t("Tuần", "Week")}
        </Button>
        <DemoNote />
      </div>
      <div className="calendar-layout">
        <section className="panel">
          <div className="calendar-header">
            <h2>
              {t("Tháng", "Month")} {month + 1}, {year}
            </h2>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Tháng trước"
                onClick={() => changeMonth(-1)}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setYear(2026);
                  setMonth(10);
                }}
              >
                {t("Hôm nay · Demo", "Today · Demo")}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Tháng sau"
                onClick={() => changeMonth(1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
          <div className="calendar-grid">
            {(t("vi", "en") === "vi"
              ? ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]
              : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
            ).map((day) => (
              <div className="calendar-day-name" key={day}>
                {day}
              </div>
            ))}
            {cells
              .filter((day, i) => view === "month" || (i >= 21 && i < 28))
              .map((day, i) => {
                const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                return (
                  <div
                    key={i}
                    className={`calendar-cell ${day === 24 && month === 10 && year === 2026 ? "today" : ""}`}
                  >
                    {day > 0 && day <= dayCount && (
                      <>
                        <span>{day}</span>
                        {deadlines
                          .filter((d) => d.date === iso)
                          .map((d) => (
                            <Pill
                              key={d.id}
                              tone={d.done ? "green" : d.priority === "high" ? "pink" : "violet"}
                            >
                              {d.title}
                            </Pill>
                          ))}
                      </>
                    )}
                  </div>
                );
              })}
          </div>
        </section>
        <section className="panel">
          <SectionTitle icon={<CalendarDays />} title={t("Công việc sắp tới", "Upcoming tasks")} />
          <div className="deadline-list">
            {[...deadlines]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((d) => (
                <div className="deadline-row" key={d.id}>
                  <div className={`date-tile ${d.priority}`}>
                    <strong>{d.day}</strong>
                    <span>{d.month}</span>
                  </div>
                  <div className={`deadline-copy ${d.done ? "done" : ""}`}>
                    <h3>{d.title}</h3>
                    <p>{d.course}</p>
                    <Pill tone={d.done ? "green" : d.priority === "high" ? "pink" : "neutral"}>
                      {d.done ? t("Hoàn thành", "Completed") : d.date}
                    </Pill>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6"
                    aria-label={`Hoàn thành ${d.title}`}
                    onClick={() => toggleDeadline(d.id)}
                  >
                    {d.done ? <Check /> : <span className="size-3.5 rounded-full border" />}
                  </Button>
                </div>
              ))}
          </div>
        </section>
      </div>
      <p className="initial-note mt-5">
        {t(
          "Không đồng bộ với Google Calendar. Không có sự kiện nào được tạo bên ngoài CampusFlow.",
          "Not synced with Google Calendar. No external calendar events are created.",
        )}
      </p>
      <Dialog open={modal} onOpenChange={setModal}>
        <DialogContent>
          <DialogTitle>{t("Thêm công việc cá nhân", "Add a personal task")}</DialogTitle>
          <DialogDescription>
            {t(
              "Chỉ thêm vào lịch trong phiên demo của CampusFlow.",
              "Adds to the CampusFlow demo calendar only.",
            )}
          </DialogDescription>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim() || !date) return;
              addDeadline(title, date);
              setTitle("");
              setModal(false);
            }}
          >
            <label className="form-field">
              {t("Tên công việc", "Task name")}
              <input
                className="form-input"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="form-field">
              {t("Ngày đến hạn", "Due date")}
              <input
                className="form-input"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <Button type="submit">
              <Plus />
              {t("Thêm công việc", "Add task")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function Career() {
  const { t, profile } = useCampus();
  const [category, setCategory] = useState("all");
  const [location, setLocation] = useState("all");
  return (
    <>
      <PageHeading
        title={t("Cơ hội nghề nghiệp", "Career Hub")}
        description={t(
          "Bước đầu tiên cho hành trình sự nghiệp của bạn.",
          "Your first step towards what comes next.",
        )}
      >
        <Pill tone="amber">{t("Nguồn việc làm chưa kết nối", "Job sources not connected")}</Pill>
      </PageHeading>
      <div className="career-profile">
        <span className="agent-avatar blue large">
          <BriefcaseBusiness />
        </span>
        <div>
          <h2>
            {profile.goal} · {profile.location}
          </h2>
          <p>{profile.skills}</p>
        </div>
        <Link className="ml-auto text-link" to="/settings">
          <Settings2 />
          {t("Chỉnh sửa", "Edit")}
        </Link>
      </div>
      <div className="filter-bar">
        {[
          { id: "all", vi: "Tất cả", en: "All" },
          { id: "ai", vi: "AI & Machine Learning", en: "AI & Machine Learning" },
          { id: "data", vi: "Data", en: "Data" },
          { id: "software", vi: "Software", en: "Software" },
        ].map((c) => (
          <Button
            key={c.id}
            variant={category === c.id ? "default" : "ghost"}
            size="sm"
            onClick={() => setCategory(c.id)}
          >
            {t(c.vi, c.en)}
          </Button>
        ))}
        <select
          className="form-input"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-label="Địa điểm việc làm"
        >
          <option value="all">{t("Mọi địa điểm", "All locations")}</option>
          <option value="hcm">TP. Hồ Chí Minh</option>
          <option value="remote">Remote</option>
        </select>
      </div>
      <section className="panel">
        <Empty
          icon={<BriefcaseBusiness />}
          title={t("Cơ hội thật cần nguồn thông tin thật", "Real opportunities need real sources")}
          detail={t(
            "Chưa có nguồn tuyển dụng được kết nối. CampusFlow không tạo vị trí, công ty, hạn ứng tuyển hay điểm phù hợp giả. Khi nguồn thật sẵn sàng, các vị trí phù hợp sẽ xuất hiện tại đây.",
            "No job sources are connected. CampusFlow does not invent listings, companies, application deadlines or match scores. Relevant opportunities will appear when real sources are available.",
          )}
        />
        <div className="flex justify-center pb-7 gap-3 flex-wrap">
          <a
            className="text-link"
            href="https://www.linkedin.com/jobs/"
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn Jobs <ExternalLink />
          </a>
          <a className="text-link" href="https://itviec.com/" target="_blank" rel="noreferrer">
            ITviec <ExternalLink />
          </a>
        </div>
      </section>
      <section className="panel panel-gap">
        <SectionTitle title={t("Theo dõi ứng tuyển", "Application tracker")} />
        <Empty
          title={t("Chưa có hồ sơ ứng tuyển", "No applications yet")}
          detail={t(
            "Chưa có vị trí nào được lưu hoặc ứng tuyển trong không gian này.",
            "No saved jobs or applications in this workspace yet.",
          )}
        />
      </section>
    </>
  );
}
export function Analytics() {
  const { tasks, items, deadlines, t } = useCampus();
  const completed = tasks.filter((task) => task.status === "completed").length;
  const countByAgent = agents
    .filter((a) => a.enabled)
    .map((a) => ({ name: a.name, count: tasks.filter((task) => task.agentId === a.id).length }));
  return (
    <>
      <PageHeading
        title={t("Báo cáo hoạt động", "Activity Analytics")}
        description={t(
          "Nhìn lại những bước tiến, dù nhỏ, mỗi ngày.",
          "See your progress, one small step at a time.",
        )}
      >
        <Pill>{t("Phiên demo hiện tại", "Current demo session")}</Pill>
      </PageHeading>
      <div className="stats-grid">
        {[
          {
            label: t("Công việc mô phỏng", "Simulated tasks"),
            count: tasks.length,
            icon: Sparkles,
          },
          { label: t("Đã hoàn thành", "Completed"), count: completed, icon: CheckCircle2 },
          {
            label: t("Cần phê duyệt", "Needs approval"),
            count: tasks.filter((task) => task.status === "waiting_approval").length,
            icon: Clock3,
          },
          {
            label: t("Nội dung đã đọc", "Read items"),
            count: items.filter((i) => i.read).length,
            icon: Inbox,
          },
          {
            label: t("Deadline hoàn tất", "Completed deadlines"),
            count: deadlines.filter((d) => d.done).length,
            icon: CalendarDays,
          },
        ].map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-top">
              <span>{s.label}</span>
              <s.icon className="size-4 text-primary" />
            </div>
            <div className="stat-number">{s.count}</div>
            <span className="stat-detail">{t("Từ dữ liệu trong phiên", "From session data")}</span>
          </div>
        ))}
      </div>
      <div className="feed-grid">
        <section className="panel">
          <SectionTitle icon={<BarChart3 />} title={t("Công việc theo trợ lý", "Tasks by agent")} />
          <div className="analytics-bars">
            {countByAgent.map((a) => (
              <div key={a.name} className="chart-column">
                <span>{a.count}</span>
                <div className={`chart-bar h-${Math.min(a.count, 4)}`} />
                <span>{a.name}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <SectionTitle title={t("Lịch sử phiên demo", "Demo session history")} />
          {tasks.length === 0 ? (
            <Empty
              title={t("Sẵn sàng cho bước tiến đầu tiên", "Ready for your first step")}
              detail={t(
                "Giao việc ở AI Workspace để xem hoạt động thực tế của phiên demo.",
                "Assign a task in AI Workspace to see actual demo-session activity.",
              )}
            />
          ) : (
            <div className="p-5 space-y-4">
              {tasks.map((task) => (
                <div key={task.id}>
                  <strong className="text-xs">{task.title}</strong>
                  <div className="mt-2">
                    <Pill>{task.status} · Demo</Pill>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <div className="mt-5">
        <DemoNote />
      </div>
    </>
  );
}
