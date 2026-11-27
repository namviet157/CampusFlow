import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Building2,
  Inbox,
  Newspaper,
  CalendarDays,
  BriefcaseBusiness,
  MessagesSquare,
  Workflow,
  ChartNoAxesCombined,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  ChevronsUpDown,
  GraduationCap,
  Sparkles,
  ArrowUpRight,
  X,
  Menu,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useCampus } from "./store";
import { AgentAvatar, Pill } from "./shared";
import { Onboarding } from "./settings";
const navigation = [
  { to: "/" as const, vi: "Tổng quan", en: "Overview", icon: LayoutDashboard },
  { to: "/inbox" as const, vi: "Hộp thư", en: "Inbox", icon: Inbox },
  { to: "/planner" as const, vi: "Lịch & công việc", en: "Planner", icon: CalendarDays },
  { to: "/workspace" as const, vi: "AI Workspace", en: "AI Workspace", icon: MessagesSquare },
  { to: "/feed" as const, vi: "Bảng tin", en: "University Feed", icon: Newspaper },
  { to: "/office" as const, vi: "Văn phòng AI", en: "AI Office", icon: Building2 },
  { to: "/career" as const, vi: "Cơ hội nghề nghiệp", en: "Career Hub", icon: BriefcaseBusiness },
  { to: "/automations" as const, vi: "Tự động hóa", en: "Automations", icon: Workflow },
  { to: "/analytics" as const, vi: "Báo cáo", en: "Analytics", icon: ChartNoAxesCombined },
  { to: "/settings" as const, vi: "Cài đặt", en: "Settings", icon: Settings2 },
];
export function AppShell({ children }: { children: ReactNode }) {
  const { profile, items, t, ready, runTask, modeLabel, isLive, streamConnected } = useCampus();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const current = navigation.find((n) => n.to === path);
  const [mini, setMini] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState("");
  const [notifications, setNotifications] = useState(false);
  const [assistant, setAssistant] = useState(false);
  const [command, setCommand] = useState("");
  const [onboarding, setOnboarding] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (mobile || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [mobile]);
  useEffect(() => {
    if (!mobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sidebarRef.current?.querySelector<HTMLButtonElement>(".menu-close")?.focus();
    const media = window.matchMedia("(width > 760px)");
    const closeOnDesktop = () => {
      if (media.matches) setMobile(false);
    };
    media.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      media.removeEventListener("change", closeOnDesktop);
      mobileToggleRef.current?.focus();
    };
  }, [mobile]);
  const unread = items.filter((i) => !i.read && !i.archived).length;
  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((name) => name.charAt(0))
    .join("");
  const query = search.trim().toLocaleLowerCase();
  const matches = query
    ? items.filter((item) => !item.archived && item.title.toLocaleLowerCase().includes(query))
    : [];
  return (
    <div className="app-shell" data-ready={ready}>
      {mobile && (
        <div className="mobile-backdrop" aria-hidden="true" onClick={() => setMobile(false)} />
      )}
      <aside
        ref={sidebarRef}
        id="workspace-navigation"
        className={`sidebar ${mini ? "mini" : ""} ${mobile ? "mobile-open" : ""}`}
        role={mobile ? "dialog" : undefined}
        aria-modal={mobile || undefined}
        aria-label={t("Điều hướng không gian", "Workspace navigation")}
        onKeyDown={(event) => {
          if (!mobile) return;
          if (event.key === "Escape") setMobile(false);
          if (event.key !== "Tab") return;
          const controls = sidebarRef.current?.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex="0"]',
          );
          if (!controls?.length) return;
          const first = controls.item(0);
          const last = controls.item(controls.length - 1);
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <Button
          variant="ghost"
          size="icon"
          className="menu-close"
          aria-label={t("Đóng menu", "Close menu")}
          onClick={() => setMobile(false)}
        >
          <X />
        </Button>
        <Link
          to="/"
          className="brand"
          aria-label={t("Trang chủ CampusFlow", "CampusFlow home")}
          onClick={() => setMobile(false)}
        >
          <span className="brand-symbol">
            <Zap fill="currentColor" aria-hidden="true" />
          </span>
          {(!mini || mobile) && (
            <div>
              <div className="brand-name">CampusFlow</div>
            </div>
          )}
        </Link>
        {(!mini || mobile) && (
          <Link to="/settings" className="university-switch" onClick={() => setMobile(false)}>
            <span className="uni-logo">
              <GraduationCap className="size-5" />
            </span>
            <span>
              <strong>ĐH Khoa học Tự nhiên</strong>
              <small>HCMUS · {t("Không gian cá nhân", "Personal workspace")}</small>
            </span>
            <ChevronsUpDown className="size-3 ml-auto text-muted-foreground" />
          </Link>
        )}
        {(!mini || mobile) && (
          <div className="nav-label">{t("Không gian làm việc", "Workspace")}</div>
        )}
        <nav className="nav-list" aria-label={t("Không gian làm việc", "Workspace")}>
          {navigation.slice(0, 7).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`nav-link ${path === n.to ? "active" : ""}`}
              title={t(n.vi, n.en)}
              aria-current={path === n.to ? "page" : undefined}
              onClick={() => setMobile(false)}
            >
              <n.icon />
              {(!mini || mobile) && (
                <>
                  <span>{t(n.vi, n.en)}</span>
                  {n.to === "/inbox" && unread > 0 && <span className="nav-count">{unread}</span>}
                </>
              )}
            </Link>
          ))}
        </nav>
        <div className="nav-divider" />
        {(!mini || mobile) && <div className="nav-label">{t("Quản lý", "Management")}</div>}
        <nav className="nav-list" aria-label={t("Quản lý", "Management")}>
          {navigation.slice(7).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`nav-link ${path === n.to ? "active" : ""}`}
              title={t(n.vi, n.en)}
              aria-current={path === n.to ? "page" : undefined}
              onClick={() => setMobile(false)}
            >
              <n.icon />
              {(!mini || mobile) && <span>{t(n.vi, n.en)}</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {(!mini || mobile) && (
            <div className="team-invite">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setMobile(false);
                  setOnboarding(true);
                }}
              >
                {t("Thiết lập hồ sơ", "Set up profile")}
                <ArrowUpRight className="size-3" />
              </Button>
            </div>
          )}
          <Link to="/settings" className="user-row" onClick={() => setMobile(false)}>
            <span className="user-avatar">{initials}</span>
            {(!mini || mobile) && (
              <>
                <div>
                  <strong>{profile.name}</strong>
                  <small>
                    {t("Sinh viên · Năm", "Student · Year")} {profile.year}
                  </small>
                </div>
                <ChevronsUpDown className="size-3 ml-auto text-muted-foreground" />
              </>
            )}
          </Link>
        </div>
      </aside>
      <div className={`main-shell ${mini ? "mini" : ""}`} inert={mobile || undefined}>
        <header className="topbar">
          <div className="topbar-left">
            <Button
              variant="ghost"
              size="icon"
              className="desktop-only size-7 text-muted-foreground"
              aria-label="Thu gọn thanh bên"
              aria-expanded={!mini}
              aria-controls="workspace-navigation"
              title="Thu gọn thanh bên"
              onClick={() => setMini(!mini)}
            >
              {mini ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="mobile-only size-7"
              ref={mobileToggleRef}
              aria-label={t(mobile ? "Đóng menu" : "Mở menu", mobile ? "Close menu" : "Open menu")}
              aria-expanded={mobile}
              aria-controls="workspace-navigation"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </Button>
            <div className="breadcrumb">
              <strong>{current ? t(current.vi, current.en) : "CampusFlow"}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <div className="global-search">
              <Search />
              <input
                ref={searchRef}
                aria-label={t("Tìm trong hộp thư", "Search inbox")}
                placeholder={t("Tìm trong hộp thư…", "Search inbox…")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSearch("");
                }}
              />
            </div>
            <span className="top-divider" />
            <span className="connected-status">
              <Pill>
                <span
                  className={`status-dot ${isLive ? (streamConnected ? "green-dot" : "amber-dot") : "amber-dot"}`}
                />
                {modeLabel}
              </Pill>
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="notification-trigger size-7 text-muted-foreground"
              aria-label="Thông báo"
              onClick={() => setNotifications(!notifications)}
            >
              <Bell className="size-4" />
            </Button>
            <Link to="/settings" className="user-avatar" aria-label={t("Cài đặt", "Settings")}>
              {initials}
            </Link>
          </div>
        </header>
        {query && (
          <div className="search-results">
            {matches.map((i) => (
              <Link
                key={i.id}
                to="/inbox"
                search={{ demoItem: i.id }}
                onClick={() => setSearch("")}
              >
                {i.title}
                <small>{i.source} · Demo</small>
              </Link>
            ))}
            {matches.length === 0 && (
              <p className="p-3 text-muted-foreground">
                {t("Không tìm thấy kết quả", "No results found")}
              </p>
            )}
          </div>
        )}
        {notifications && (
          <div className="notification-list">
            <h3>
              {t("Thông báo", "Notifications")} <Pill>{modeLabel}</Pill>
            </h3>
            {items
              .filter((i) => i.important && !i.read && !i.archived)
              .map((i) => (
                <div key={i.id}>
                  <Link
                    to="/inbox"
                    search={{ demoItem: i.id }}
                    onClick={() => setNotifications(false)}
                  >
                    <p>{i.title}</p>
                  </Link>
                </div>
              ))}
            <Button variant="ghost" size="sm" onClick={() => setNotifications(false)}>
              {t("Đóng", "Close")}
            </Button>
          </div>
        )}
        <main className="page-content">{children}</main>
      </div>
      <Button
        className="floating-assistant client-ready"
        inert={mobile || undefined}
        onClick={() => setAssistant(true)}
      >
        <Sparkles />
        {t("Hỏi Flow AI", "Ask Flow AI")}
        <span className="opacity-60 text-[9px]">{modeLabel}</span>
      </Button>
      <Dialog open={assistant} onOpenChange={setAssistant}>
        <DialogContent>
          <DialogTitle className="flex items-center gap-3">
            <AgentAvatar id="supervisor" />
            Flow AI <Pill>{modeLabel}</Pill>
          </DialogTitle>
          <DialogDescription>
            {isLive
              ? t(
                  "Trợ lý cá nhân của bạn · Công việc chạy qua máy chủ CampusFlow",
                  "Your personal assistant · Tasks run through the CampusFlow server",
                )
              : t(
                  "Trợ lý cá nhân của bạn · Chỉ sử dụng dữ liệu minh họa",
                  "Your personal assistant · Uses demo data only",
                )}
          </DialogDescription>
          <form
            className="flex gap-2 mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!command.trim()) return;
              runTask(command);
              setCommand("");
              setAssistant(false);
            }}
          >
            <input
              className="form-input flex-1"
              aria-label="Yêu cầu nhanh"
              placeholder={t("Bạn muốn Flow làm gì?", "What should Flow do?")}
              value={command}
              onChange={(e) => setCommand(e.target.value)}
            />
            <Button type="submit">
              <Sparkles />
              {t("Gửi", "Send")}
            </Button>
          </form>
          <Link to="/workspace" className="text-link" onClick={() => setAssistant(false)}>
            {t("Mở AI Workspace và xem kết quả", "Open AI Workspace to view results")}
            <ArrowUpRight />
          </Link>
        </DialogContent>
      </Dialog>
      <Onboarding open={onboarding} onClose={() => setOnboarding(false)} />
    </div>
  );
}
