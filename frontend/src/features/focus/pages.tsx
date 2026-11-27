import { useDeferredValue, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Inbox as InboxIcon,
  Info,
  LayoutDashboard,
  Newspaper,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth";
import { api, request } from "@/lib/api/client";
import {
  useEntries,
  useEntry,
  useFocusEvents,
  useIntegrations,
  useOverview,
  useProfile,
  useReview,
  type Entry,
  type Scope,
} from "./data";

const zone = "Asia/Ho_Chi_Minh";
const timestamp = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: zone,
});
const calendarDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "full", timeZone: zone });
const clock = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: zone,
});
const sourceNames: Record<string, string> = {
  gmail: "Gmail",
  announcement: "Thông báo",
  workspace: "AI Workspace",
  briefing: "Bản tin AI",
};
const states: Record<string, string> = {
  queued: "Đang chờ AI",
  running: "AI đang xử lý",
  awaiting_approval: "AI đã xử lý · Cần duyệt",
  completed: "Đã duyệt kết quả AI",
  rejected: "Đã từ chối kết quả AI",
  failed: "AI xử lý thất bại",
  cancelled: "Đã hủy xử lý",
};
const mainLinks = [
  { to: "/", label: "Tổng quan", short: "Hôm nay", Icon: LayoutDashboard },
  { to: "/inbox", label: "Hộp thư", short: "Hộp thư", Icon: InboxIcon },
  { to: "/planner", label: "Lịch & công việc", short: "Lịch", Icon: CalendarDays },
  { to: "/workspace", label: "AI Workspace", short: "AI", Icon: Sparkles },
] as const;
const extraLinks = [
  { to: "/office", label: "Văn phòng AI", Icon: Building2 },
  { to: "/feed", label: "Thông báo", Icon: Newspaper },
  { to: "/automations", label: "Nguồn & tự động hóa", Icon: Workflow },
  { to: "/analytics", label: "Báo cáo", Icon: BarChart3 },
  { to: "/career", label: "Cơ hội nghề nghiệp", Icon: BriefcaseBusiness },
  { to: "/welcome", label: "Giới thiệu CampusFlow", Icon: Info },
] as const;

function formatTime(value: string) {
  return timestamp.format(new Date(value));
}
function formatDate(value: string) {
  return value.split("-").reverse().join("/");
}
function sourceLabel(item: Entry) {
  return sourceNames[item.source] ?? item.source;
}
function itemHref(item: Entry) {
  const route =
    item.source === "gmail" ? "/inbox" : item.source === "announcement" ? "/feed" : "/workspace";
  return `${route}?item=${encodeURIComponent(item.id)}`;
}

export function FocusShell({ children }: { children: ReactNode }) {
  const profile = useProfile();
  const path = useRouterState({ select: ({ location }) => location.pathname });
  const more = useRef<HTMLDetailsElement>(null);
  const [offline, setOffline] = useState(false);
  useFocusEvents();
  const avatar = profile.data?.display_name
    .split(" ")
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join("")
    .toLocaleUpperCase("vi");
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      const search = document.querySelector<HTMLInputElement>("#focus-search");
      if (search?.getClientRects().length) search.focus();
      else window.location.assign("/inbox?search=1");
    };
    const updateNetwork = () => setOffline(!navigator.onLine);
    updateNetwork();
    window.addEventListener("keydown", handle);
    window.addEventListener("online", updateNetwork);
    window.addEventListener("offline", updateNetwork);
    return () => {
      window.removeEventListener("keydown", handle);
      window.removeEventListener("online", updateNetwork);
      window.removeEventListener("offline", updateNetwork);
    };
  }, []);
  return (
    <div className="focus-shell">
      <a href="#focus-main" className="focus-skip">
        Chuyển đến nội dung
      </a>
      <aside className="focus-sidebar">
        <Link to="/" className="focus-brand">
          <span>
            <Zap size={20} fill="currentColor" aria-hidden="true" />
          </span>
          CampusFlow
        </Link>
        <nav aria-label="Không gian học tập" className="focus-nav">
          <div className="focus-nav-label">Bàn học</div>
          {mainLinks.map(({ to, label, short, Icon }) => (
            <Link
              key={to}
              to={to}
              aria-label={label}
              activeOptions={{ exact: true, includeSearch: false }}
            >
              <Icon aria-hidden="true" />
              <span className="focus-nav-full">{label}</span>
              <span className="focus-nav-short" aria-hidden="true">
                {short}
              </span>
            </Link>
          ))}
          <details
            key={path}
            ref={more}
            className="focus-more"
            onKeyDown={(event) => {
              if (event.key !== "Escape" || !more.current?.open) return;
              more.current.open = false;
              more.current.querySelector("summary")?.focus();
            }}
          >
            <summary>
              <ChevronDown aria-hidden="true" /> Thêm
            </summary>
            <div>
              {extraLinks.map(({ to, label, Icon }) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: true, includeSearch: false }}
                  onClick={(event) => {
                    if (more.current) {
                      more.current.open = false;
                      if (event.currentTarget.getAttribute("aria-current") === "page")
                        more.current.querySelector("summary")?.focus();
                    }
                  }}
                >
                  <Icon aria-hidden="true" /> {label}
                </Link>
              ))}
            </div>
          </details>
        </nav>
        <Link to="/settings" className="focus-profile" aria-label="Cài đặt hồ sơ và kết nối">
          <span className="focus-avatar" aria-hidden="true">
            {avatar || <SettingsIcon size={18} />}
          </span>
          <span className="focus-profile-name">
            {profile.data?.display_name ?? "Cài đặt"}
            <small>Hồ sơ và kết nối</small>
          </span>
        </Link>
      </aside>
      <main className="focus-main" id="focus-main" tabIndex={-1}>
        {offline && (
          <p role="status" className="focus-panel focus-error">
            Đang mất kết nối mạng. Dữ liệu đã tải có thể chưa cập nhật.
          </p>
        )}
        {children}
      </main>
    </div>
  );
}

function Heading({
  title,
  children,
  aside,
  agenda = false,
}: {
  title: string;
  children?: ReactNode;
  aside?: ReactNode;
  agenda?: boolean;
}) {
  return (
    <header className={`focus-heading${agenda ? " focus-agenda" : ""}`}>
      <div>
        <h1>{title}</h1>
        {children}
      </div>
      {aside}
    </header>
  );
}

function Panel({
  title,
  children,
  className,
  icon,
  count,
}: {
  title: string;
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
  count?: number;
}) {
  return (
    <section className={`focus-panel${className ? ` ${className}` : ""}`}>
      <h2>
        {icon}
        {title}
        {count !== undefined && <span className="focus-count">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

function Pending({
  loading,
  error,
  retry,
}: {
  loading: boolean;
  error: boolean;
  retry: () => unknown;
}) {
  if (error)
    return (
      <div role="alert" className="focus-error">
        Không lấy được dữ liệu từ máy chủ. <button onClick={() => void retry()}>Thử lại</button>
      </div>
    );
  if (loading)
    return (
      <p role="status" className="focus-muted">
        Đang tải dữ liệu…
      </p>
    );
  return null;
}

function EntryRows({
  items,
  empty,
  deadlines = false,
}: {
  items: Entry[];
  empty: string;
  deadlines?: boolean;
}) {
  if (!items.length) return <p className="focus-muted">{empty}</p>;
  return (
    <ul className="focus-rows">
      {items.map((item) => (
        <li key={item.id}>
          <a className="focus-row" href={itemHref(item)}>
            <span>
              <strong>{item.title}</strong>
              <small>
                {sourceLabel(item)} · {formatTime(item.received_at)}
              </small>
            </span>
            <span className="focus-row-meta">
              {deadlines && item.confirmed_deadline ? (
                <time dateTime={item.confirmed_deadline}>
                  {formatDate(item.confirmed_deadline)}
                </time>
              ) : item.work_done ? (
                "Đã làm xong việc"
              ) : (
                (states[item.state] ?? item.state)
              )}
              <ChevronRight size={16} aria-hidden="true" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Sources() {
  const query = useIntegrations();
  const state = query.data;
  return (
    <>
      <Pending loading={query.isPending} error={query.isError} retry={query.refetch} />
      {state && (
        <dl className="focus-sources">
          <div>
            <dt>Gmail</dt>
            <dd>
              {state.gmail_last_import ? (
                <>Đã nhận thư thật lúc {formatTime(state.gmail_last_import)}.</>
              ) : (
                "Chưa nhận thư Gmail thật."
              )}{" "}
              {state.gmail_oauth_configured === true
                ? "WF Gmail có gắn OAuth; chưa kiểm tra phiên cấp quyền hiện tại."
                : state.gmail_oauth_configured === false
                  ? "Chưa thấy OAuth gắn đủ vào workflow Gmail."
                  : "Chưa đọc được cấu hình Gmail."}
              <small>
                Đồng bộ tự động:{" "}
                {state.gmail_polling === true
                  ? "đang bật"
                  : state.gmail_polling === false
                    ? "đang tắt"
                    : "chưa xác minh"}
                .
              </small>
              {state.gmail_workflow === "error" || state.gmail_workflow === "crashed" ? (
                <small>
                  Lượt workflow được lưu gần nhất gặp lỗi. Mở n8n để kiểm tra; nếu báo lỗi OAuth,
                  hãy cấp quyền lại.
                </small>
              ) : (
                !state.gmail_workflow && (
                  <small>Không có lịch sử lượt chạy Gmail để xác định lỗi OAuth.</small>
                )
              )}
            </dd>
          </div>
          <div>
            <dt>Thông báo</dt>
            <dd>
              {state.announcement_last_import
                ? `Đã nhận lúc ${formatTime(state.announcement_last_import)}.`
                : "Chưa nhận thông báo thật. Kiểm tra nguồn trong n8n."}
            </dd>
          </div>
          <div>
            <dt>OpenAI</dt>
            <dd>
              {state.ai_configured ? "Đã cấu hình API." : "Chưa cấu hình AI thật."}{" "}
              {state.ai_last_success && <>Kết quả gần nhất: {formatTime(state.ai_last_success)}.</>}
            </dd>
          </div>
          <div>
            <dt>n8n</dt>
            <dd>
              {state.n8n === "ready"
                ? "Máy chủ sẵn sàng."
                : state.n8n === "unreachable"
                  ? "Máy chủ không phản hồi."
                  : "Chưa đo trạng thái máy chủ."}{" "}
              <a href="http://localhost:5678/" target="_blank" rel="noreferrer">
                Mở n8n <ArrowUpRight size={13} />
              </a>
            </dd>
          </div>
          <div>
            <dt>Worker</dt>
            <dd>
              {state.worker === "observed"
                ? "Đã ghi nhận vòng xử lý."
                : state.worker === "stale"
                  ? "Không thấy tín hiệu gần đây."
                  : "Chưa có tín hiệu."}{" "}
              {state.worker_seen_at && <small>Cập nhật {formatTime(state.worker_seen_at)}.</small>}
              {!!state.retrying_jobs && (
                <small>{state.retrying_jobs} tác vụ đang chờ thử lại.</small>
              )}
              {!!state.failed_jobs && (
                <small>{state.failed_jobs} tác vụ đang ở trạng thái thất bại.</small>
              )}
            </dd>
          </div>
        </dl>
      )}
    </>
  );
}

export function TodayDashboard() {
  const profile = useProfile();
  const overview = useOverview();
  const [current, setCurrent] = useState<Date>();
  useEffect(() => {
    const tick = () => setCurrent(new Date());
    tick();
    const timer = setInterval(tick, 15_000);
    return () => clearInterval(timer);
  }, []);
  const data = overview.data;
  return (
    <>
      <Heading
        title="Tập trung hôm nay"
        agenda
        aside={
          current && (
            <time className="focus-date-tab" dateTime={current.toISOString()}>
              <CalendarDays size={20} aria-hidden="true" />
              <span>
                <strong>{calendarDate.format(current)}</strong>
                <small>{clock.format(current)} ICT</small>
              </span>
            </time>
          )
        }
      >
        <p>
          {profile.data ? `Chào ${profile.data.display_name}. ` : ""}Xem việc cần xử lý và các hạn
          nộp sắp tới.
        </p>
      </Heading>
      <Pending loading={overview.isPending} error={overview.isError} retry={overview.refetch} />
      {data && (
        <div className="focus-overview">
          <Panel
            title="Cần bạn xem"
            className="focus-attention"
            icon={<InboxIcon aria-hidden="true" />}
            count={data.attention.length}
          >
            <EntryRows
              items={data.attention}
              empty="Chưa có thư chưa đọc, mục quan trọng hay kết quả AI cần duyệt."
            />
            <Link to="/inbox" className="focus-inline">
              Mở hộp thư <ChevronRight size={15} aria-hidden="true" />
            </Link>
          </Panel>
          <Panel
            title="Hạn đã xác nhận"
            className="focus-deadlines"
            icon={<CalendarDays aria-hidden="true" />}
            count={data.deadlines.length}
          >
            <EntryRows
              items={data.deadlines}
              deadlines
              empty="Chưa có hạn đã xác nhận. Xem các ngày được đề xuất trong Lịch & công việc."
            />
            {data.suggested_deadlines.length > 0 && (
              <div className="focus-suggestions">
                <h3>Hạn cần xác nhận</h3>
                <ul className="focus-rows">
                  {data.suggested_deadlines.map((item) => (
                    <li key={item.id}>
                      <a className="focus-row" href={itemHref(item)}>
                        <span>
                          <strong>{item.title}</strong>
                          <small>{sourceLabel(item)}</small>
                        </span>
                        <span className="focus-row-meta">
                          {item.proposed ? (
                            <time dateTime={item.proposed}>{formatDate(item.proposed)}</time>
                          ) : (
                            "Cần đối chiếu"
                          )}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Link to="/planner" className="focus-inline">
              Mở lịch <ChevronRight size={15} />
            </Link>
          </Panel>
          <Panel
            title="AI đã xử lý gần đây"
            className="focus-recent"
            icon={<Sparkles aria-hidden="true" />}
          >
            <EntryRows items={data.recent_ai} empty="Chưa có kết quả AI từ nguồn thật." />
            <Link to="/workspace" className="focus-inline">
              Xem AI Workspace <ChevronRight size={15} />
            </Link>
          </Panel>
        </div>
      )}
      <details className="focus-panel focus-sync">
        <summary>
          <Workflow size={18} aria-hidden="true" /> Nguồn và lần đồng bộ{" "}
          <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <Sources />
      </details>
      <Link to="/office" className="focus-inline">
        <Building2 size={18} aria-hidden="true" /> Mở Văn phòng AI
      </Link>
    </>
  );
}

function Deadline({ item, children }: { item: Entry; children?: ReactNode }) {
  if (!item.evidence.length && !item.confirmed_deadline && !item.ai_deadline) return null;
  return (
    <section className="focus-deadline">
      <h3>
        {item.confirmed_deadline
          ? "Hạn đã xác nhận"
          : item.needs_review
            ? "Các ngày cần đối chiếu"
            : "Hạn đề xuất · Chưa xác nhận"}
      </h3>
      {item.confirmed_deadline && <strong>{formatDate(item.confirmed_deadline)}</strong>}
      {!item.confirmed_deadline && item.proposed && <strong>{formatDate(item.proposed)}</strong>}
      {item.ai_deadline && item.ai_deadline !== item.proposed && (
        <p className="focus-muted">
          Kết quả AI trước đây ghi {item.ai_deadline}; cần đối chiếu với nguồn.
        </p>
      )}
      <ul className="focus-evidence">
        {item.evidence.map((evidence) => (
          <li key={evidence.offset}>
            {evidence.kind === "extension" ? "Gia hạn" : "Hạn nêu trong nguồn"}: {evidence.literal}
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}

function EntryDetail({ item, back }: { item: Entry; back?: () => void }) {
  const review = useReview(item.id);
  const client = useQueryClient();
  const taskAction = useMutation({
    mutationFn: (action: "approve" | "reject" | "cancel" | "retry") =>
      action === "cancel"
        ? api.cancelTask(item.id)
        : action === "retry"
          ? api.retryTask(item.id)
          : api.decideTask(item.id, action),
    onSuccess: () => client.invalidateQueries({ queryKey: ["focus"] }),
  });
  const [selectedDate, setSelectedDate] = useState(item.proposed ?? "");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const options = [...new Set(item.evidence.map((value) => value.date))];
  const busy = review.isPending || taskAction.isPending;
  return (
    <article className="focus-detail">
      {back && (
        <button type="button" className="focus-back" onClick={back}>
          <ArrowLeft size={16} /> Danh sách
        </button>
      )}
      <p className="focus-muted">
        {sourceLabel(item)} · CampusFlow nhận {formatTime(item.received_at)}
      </p>
      <h2 ref={heading} tabIndex={-1}>
        {item.title}
      </h2>
      {item.sender && <p className="focus-muted">{item.sender}</p>}
      <div className="focus-actions">
        {item.original_url && (
          <a href={item.original_url} target="_blank" rel="noreferrer">
            Mở thư gốc <ArrowUpRight size={14} />
          </a>
        )}
        {(item.source === "gmail" || item.source === "announcement") && (
          <>
            <button disabled={busy} onClick={() => review.mutate({ is_read: !item.is_read })}>
              {item.is_read ? "Đánh dấu chưa đọc" : "Đánh dấu đã đọc"}
            </button>
            <button
              disabled={busy}
              aria-pressed={item.important}
              onClick={() => review.mutate({ important: !item.important })}
            >
              Quan trọng
            </button>
            <button disabled={busy} onClick={() => review.mutate({ archived: !item.archived })}>
              {item.archived ? "Bỏ lưu trữ" : "Lưu trữ"}
            </button>
          </>
        )}
      </div>
      <section className="focus-analysis">
        <h3>Tóm tắt AI</h3>
        <p className="focus-status">{states[item.state] ?? item.state}</p>
        <p>{item.summary ?? "Chưa có tóm tắt từ AI."}</p>
        {item.suggested_action && (
          <p>
            <strong>Việc nên làm:</strong> {item.suggested_action}
          </p>
        )}
        {item.analysis_at && (
          <p className="focus-muted">
            {item.provenance} · {formatTime(item.analysis_at)}
          </p>
        )}
        {item.state === "awaiting_approval" && (
          <div className="focus-actions">
            <button
              className="focus-primary"
              disabled={busy}
              onClick={() => taskAction.mutate("approve")}
            >
              Duyệt kết quả AI
            </button>
            <button disabled={busy} onClick={() => taskAction.mutate("reject")}>
              Từ chối kết quả AI
            </button>
          </div>
        )}
        {item.state === "failed" && item.source === "workspace" && (
          <button disabled={busy} onClick={() => taskAction.mutate("retry")}>
            Thử xử lý lại
          </button>
        )}
        {item.state === "queued" && (
          <button disabled={busy} onClick={() => taskAction.mutate("cancel")}>
            Hủy yêu cầu AI
          </button>
        )}
      </section>
      <Deadline item={item}>
        {item.confirmed_deadline ? (
          <button disabled={busy} onClick={() => review.mutate({ confirmed_deadline: null })}>
            Bỏ hạn đã xác nhận
          </button>
        ) : (
          options.length > 0 && (
            <div className="focus-actions">
              <label>
                Ngày từ nguồn{" "}
                <select
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                >
                  <option value="">Chọn ngày</option>
                  {options.map((value) => (
                    <option key={value} value={value}>
                      {formatDate(value)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="focus-primary"
                disabled={busy || !selectedDate}
                onClick={() => review.mutate({ confirmed_deadline: selectedDate })}
              >
                Xác nhận và thêm vào lịch
              </button>
            </div>
          )
        )}
      </Deadline>
      {item.confirmed_deadline && (
        <div className="focus-actions">
          <button
            aria-pressed={item.work_done}
            disabled={busy}
            onClick={() => review.mutate({ work_done: !item.work_done })}
          >
            {item.work_done ? "Mở lại công việc" : "Đánh dấu đã làm xong việc"}
          </button>
          <span className="focus-muted">
            {item.work_done ? "Công việc đã hoàn thành" : "Công việc chưa hoàn thành"}
          </span>
        </div>
      )}
      {(review.isError || taskAction.isError) && (
        <p className="focus-error" role="alert">
          Không lưu được thay đổi. Hãy thử lại.
        </p>
      )}
    </article>
  );
}

function useSelected() {
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setSelected(new URLSearchParams(window.location.search).get("item"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  function select(id: string | null) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("item", id);
    else url.searchParams.delete("item");
    window.history.replaceState(window.history.state, "", url);
    setSelected(id);
  }
  return [selected, select] as const;
}

function Collection({
  title,
  source,
  calendar = false,
  workspace = false,
}: {
  title: string;
  source: "gmail" | "announcement" | "all";
  calendar?: boolean;
  workspace?: boolean;
}) {
  const [selected, select] = useSelected();
  const [scope, setScope] = useState<Scope>(
    calendar ? "calendar" : source === "gmail" ? "inbox" : "all",
  );
  const [q, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const backToList = () => {
    select(null);
    requestAnimationFrame(() =>
      (search.current ?? document.querySelector<HTMLElement>("#focus-main"))?.focus(),
    );
  };
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("search")) search.current?.focus();
  }, []);
  const deferred = useDeferredValue(q);
  const query = useEntries(source, scope, deferred);
  const detail = useEntry(selected);
  const items = query.data?.pages.flatMap((page) => page.items);
  return (
    <>
      <Heading title={title}>
        {calendar
          ? "Hạn từ nguồn thật; chỉ ngày bạn xác nhận mới được thêm vào lịch CampusFlow."
          : workspace
            ? "Kết quả AI, nguồn tham chiếu và quyết định của bạn."
            : "Xem và xử lý nội dung đã nhận trên CampusFlow."}
      </Heading>
      {workspace && <NewRequest />}
      <div className={`focus-split ${selected ? "focus-split-detail" : ""}`}>
        <section className="focus-list focus-panel" aria-label="Danh sách">
          <div className="focus-filters">
            <label className="focus-search">
              <Search size={16} aria-hidden="true" />
              <input
                id="focus-search"
                ref={search}
                value={q}
                maxLength={200}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tiêu đề hoặc người gửi"
                aria-label="Tìm theo tiêu đề hoặc người gửi"
              />
              <kbd>Ctrl K</kbd>
            </label>
            {source === "gmail" && (
              <label>
                Lọc thư{" "}
                <select
                  value={scope}
                  onChange={(event) => {
                    setScope(event.target.value as Scope);
                    select(null);
                  }}
                >
                  <option value="inbox">Hộp thư</option>
                  <option value="unread">Chưa đọc</option>
                  <option value="important">Quan trọng</option>
                  <option value="archive">Lưu trữ</option>
                </select>
              </label>
            )}
          </div>
          <Pending loading={query.isPending} error={query.isError} retry={query.refetch} />
          {items && !items.length && (
            <p className="focus-muted">
              Không có mục phù hợp.{" "}
              {q ? "Thử từ khóa khác." : <Link to="/automations">Xem tình trạng nguồn.</Link>}
            </p>
          )}
          {items && (
            <ul className="focus-rows">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="focus-list-choice"
                    aria-current={selected === item.id ? "true" : undefined}
                    onClick={() => select(item.id)}
                  >
                    <strong>{item.title}</strong>
                    <small>
                      {item.sender || sourceLabel(item)} · {formatTime(item.received_at)}
                    </small>
                    <small>
                      {calendar
                        ? item.confirmed_deadline
                          ? `Đã xác nhận: ${formatDate(item.confirmed_deadline)}`
                          : item.proposed
                            ? `Đề xuất: ${formatDate(item.proposed)}`
                            : "Cần đối chiếu ngày"
                        : source === "gmail"
                          ? `${item.is_read ? "Đã đọc" : "Chưa đọc"}${item.important ? " · Quan trọng" : ""}`
                          : (states[item.state] ?? item.state)}
                    </small>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {query.hasNextPage && (
            <button disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
              Tải thêm
            </button>
          )}
        </section>
        <section className="focus-panel focus-detail-panel" aria-label="Chi tiết">
          {selected ? (
            <>
              <Pending loading={detail.isPending} error={detail.isError} retry={detail.refetch} />
              {detail.data ? (
                <EntryDetail key={detail.data.id} item={detail.data} back={backToList} />
              ) : (
                <button className="focus-back" onClick={backToList}>
                  <ArrowLeft size={16} /> Danh sách
                </button>
              )}
            </>
          ) : (
            <p className="focus-muted">Chọn một mục để xem chi tiết và nguồn.</p>
          )}
        </section>
      </div>
    </>
  );
}

function NewRequest() {
  const integration = useIntegrations();
  const client = useQueryClient();
  const [title, setTitle] = useState("");
  const send = useMutation({
    mutationFn: (value: string) => api.createTask(value, crypto.randomUUID()),
    onSuccess: () => {
      setTitle("");
      void client.invalidateQueries({ queryKey: ["focus"] });
    },
  });
  return (
    <form
      className="focus-panel focus-request"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) send.mutate(title.trim());
      }}
    >
      <label>
        Yêu cầu AI{" "}
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={300} />
      </label>
      <button
        className="focus-primary"
        disabled={!title.trim() || send.isPending || !integration.data?.ai_configured}
      >
        Gửi yêu cầu
      </button>
      {integration.data?.ai_configured === false && (
        <p className="focus-muted">Chưa cấu hình AI thật.</p>
      )}
      {send.isError && (
        <p role="alert" className="focus-error">
          Không gửi được yêu cầu.
        </p>
      )}
    </form>
  );
}

export function TodayInbox() {
  return <Collection title="Hộp thư" source="gmail" />;
}
export function TodayFeed() {
  return <Collection title="Thông báo" source="announcement" />;
}
export function TodayPlanner() {
  return <Collection title="Lịch & công việc" source="all" calendar />;
}
export function TodayWorkspace() {
  return <Collection title="AI Workspace" source="all" workspace />;
}
export function TodayAutomations() {
  return (
    <>
      <Heading title="Nguồn & tự động hóa">
        Trạng thái quan sát từ máy chủ và các lần nhận dữ liệu thật.
      </Heading>
      <Panel title="Tích hợp">
        <Sources />
      </Panel>
    </>
  );
}
export function TodayOffice() {
  const overview = useOverview();
  return (
    <>
      <Heading title="Văn phòng AI">Theo dõi việc các trợ lý đã xử lý.</Heading>
      <div className="focus-team">
        <span>
          <Sparkles /> Flow · Điều phối
        </span>
        <span>
          <InboxIcon /> Milo · Hộp thư
        </span>
        <span>
          <CalendarDays /> Nova · Học vụ
        </span>
      </div>
      <Panel title="Hoạt động gần đây">
        <Pending loading={overview.isPending} error={overview.isError} retry={overview.refetch} />
        {overview.data && (
          <EntryRows items={overview.data.recent_ai} empty="Chưa có kết quả AI từ nguồn thật." />
        )}
      </Panel>
      <Link to="/workspace" className="focus-inline">
        Mở AI Workspace <ChevronRight size={15} />
      </Link>
    </>
  );
}
export function TodayAnalytics() {
  return (
    <>
      <Heading title="Báo cáo" />
      <Panel title="Chưa khả dụng">
        <p className="focus-muted">
          Chưa có báo cáo tổng hợp. Bạn có thể xem kết quả đã lưu trong{" "}
          <Link to="/workspace">AI Workspace</Link>.
        </p>
      </Panel>
    </>
  );
}
export function TodayCareer() {
  return (
    <>
      <Heading title="Cơ hội nghề nghiệp" />
      <Panel title="Chưa kết nối nguồn">
        <p className="focus-muted">CampusFlow chưa có nguồn cơ hội nghề nghiệp để hiển thị.</p>
      </Panel>
    </>
  );
}
export function TodaySettings() {
  const query = useProfile();
  const client = useQueryClient();
  const { logout } = useAuth();
  const [draft, setDraft] = useState<string>();
  const save = useMutation({
    mutationFn: (display_name: string) =>
      request<{ display_name: string }>("/focus/profile", {
        method: "PUT",
        body: { display_name },
      }),
    onSuccess: (profile) => {
      client.setQueryData(["focus", "profile"], profile);
      setDraft(undefined);
    },
  });
  const signOut = useMutation({
    mutationFn: logout,
    onSettled: () => client.removeQueries({ queryKey: ["focus"] }),
  });
  return (
    <>
      <Heading title="Cài đặt" />
      <Panel title="Hồ sơ">
        <Pending loading={query.isPending} error={query.isError} retry={query.refetch} />
        {query.data && (
          <form
            className="focus-request"
            onSubmit={(event) => {
              event.preventDefault();
              if (draft?.trim()) save.mutate(draft);
            }}
          >
            <label>
              Tên hiển thị{" "}
              <input
                value={draft ?? query.data.display_name}
                maxLength={100}
                onChange={(event) => setDraft(event.target.value)}
              />
            </label>
            <button className="focus-primary" disabled={!draft?.trim() || save.isPending}>
              Lưu hồ sơ
            </button>
            {save.isSuccess && draft === undefined && <span role="status">Đã lưu hồ sơ.</span>}
            {save.isError && (
              <span role="alert" className="focus-error">
                Không lưu được hồ sơ.
              </span>
            )}
          </form>
        )}
      </Panel>
      <Panel title="Tích hợp">
        <Sources />
      </Panel>
      <button onClick={() => signOut.mutate()} disabled={signOut.isPending}>
        Đăng xuất
      </button>
    </>
  );
}
