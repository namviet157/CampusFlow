import { useState } from "react";
import {
  Search,
  ArrowLeft,
  Star,
  Archive,
  Bookmark,
  ArrowUpRight,
  Mail,
  Sparkles,
  Filter,
  Newspaper,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCampus } from "./store";
import { PageHeading, Pill, Empty, DemoNote } from "./shared";
export function Inbox({ initialItem }: { initialItem?: number }) {
  const { items, updateItem, t } = useCampus();
  const [category, setCategory] = useState("Tất cả");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [selected, setSelected] = useState(initialItem ?? 1);
  const [showDetail, setShowDetail] = useState(initialItem !== undefined);
  const [archived, setArchived] = useState(false);
  const filtered = items.filter(
    (i) =>
      i.archived === archived &&
      (category === "Tất cả" || i.category === category) &&
      i.title.toLowerCase().includes(query.toLowerCase()) &&
      (source === "all" ||
        (source === "mail" ? i.source.includes("Email") : i.source.includes("HCMUS"))),
  );
  const item = filtered.find((i) => i.id === selected) ?? filtered[0];
  return (
    <>
      <PageHeading
        title={t("Hộp thư thông minh", "Smart Inbox")}
        description={t(
          "Những thông tin quan trọng, được sắp xếp gọn gàng cho bạn.",
          "Important information, organized just for you.",
        )}
      >
        <Pill tone="amber">Gmail · {t("Chưa kết nối", "Not connected")}</Pill>
      </PageHeading>
      <div className="filter-bar">
        {["Tất cả", "Học vụ", "Giảng viên", "Bài tập", "Học bổng", "Sự kiện"].map((c) => (
          <Button
            key={c}
            variant={category === c ? "default" : "ghost"}
            size="sm"
            onClick={() => setCategory(c)}
          >
            {c === "Tất cả" ? t("Tất cả", "All") : c}
          </Button>
        ))}
        <select
          className="form-input text-[10px]"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          aria-label="Nguồn hộp thư"
        >
          <option value="all">{t("Mọi nguồn", "All sources")}</option>
          <option value="mail">Email demo</option>
          <option value="university">HCMUS demo</option>
        </select>
        <Button
          variant={archived ? "secondary" : "ghost"}
          size="icon"
          aria-label="Xem lưu trữ"
          title="Lưu trữ trong CampusFlow"
          onClick={() => setArchived(!archived)}
        >
          <Archive />
        </Button>
        <div className="content-search">
          <Search />
          <input
            placeholder={t("Tìm trong hộp thư…", "Search inbox…")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Tìm hộp thư"
          />
        </div>
      </div>
      <div className={`inbox-layout${item && showDetail ? " inbox-layout-detail" : ""}`}>
        <div className="inbox-list">
          {filtered.map((i) => (
            <Button
              variant="ghost"
              key={i.id}
              className={`inbox-item ${item?.id === i.id ? "selected" : ""}`}
              aria-current={item?.id === i.id ? "true" : undefined}
              onClick={() => {
                setSelected(i.id);
                setShowDetail(true);
                updateItem(i.id, { read: true });
              }}
            >
              <div className="w-full">
                <div className="flex justify-between items-center gap-2">
                  <Pill tone={i.important ? "blue" : "neutral"}>{i.category}</Pill>
                  <span className="text-[9px] text-muted-foreground">{i.date}</span>
                  {!i.read && <span className="status-dot" />}
                </div>
                <h3>{i.title}</h3>
                <p>{i.summary}</p>
              </div>
            </Button>
          ))}
          {filtered.length === 0 && (
            <Empty
              title={t("Hộp thư trống", "Inbox is empty")}
              detail={t(
                "Thử thay đổi bộ lọc hoặc từ khóa.",
                "Try adjusting filters or search terms.",
              )}
              icon={<Mail />}
            />
          )}
        </div>
        {item ? (
          <article className="inbox-detail">
            <Button className="inbox-back" variant="outline" onClick={() => setShowDetail(false)}>
              <ArrowLeft aria-hidden="true" /> {t("Danh sách thư", "Message list")}
            </Button>
            <div className="flex items-center justify-between">
              <Pill>Demo · {t("Nội dung tổng hợp", "Synthetic content")}</Pill>
              <span className="text-[10px] text-muted-foreground">{item.date}</span>
            </div>
            <h2>{item.title}</h2>
            <p>{item.source}</p>
            <div className="summary-box">
              <h3>
                <Sparkles />
                {t("Tóm tắt AI · Minh họa", "AI summary · Demo")}
              </h3>
              <p>{item.summary}</p>
            </div>
            <p>
              {t(
                "Đây là nội dung mẫu để trải nghiệm hộp thư. Không phải email hay thông báo thật. Các thao tác chỉ ảnh hưởng dữ liệu trong phiên demo.",
                "This is sample inbox content, not a real email or announcement. Actions only affect this demo session.",
              )}
            </p>
            <div className="detail-tools mt-7">
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateItem(item.id, { important: !item.important })}
              >
                <Star className={item.important ? "fill-current text-warning" : ""} />
                {item.important
                  ? t("Bỏ quan trọng", "Unmark important")
                  : t("Đánh dấu quan trọng", "Mark important")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateItem(item.id, { archived: !item.archived })}
              >
                <Archive />
                {item.archived ? t("Khôi phục", "Restore") : t("Lưu trữ", "Archive")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateItem(item.id, { read: !item.read })}
              >
                <Check />
                {item.read
                  ? t("Đánh dấu chưa đọc", "Mark unread")
                  : t("Đánh dấu đã đọc", "Mark read")}
              </Button>
            </div>
            {item.sourceUrl && (
              <a className="text-link mt-6" href={item.sourceUrl} target="_blank" rel="noreferrer">
                {t(
                  "Website của nguồn · không phải liên kết bài thật",
                  "Source website · not an actual article",
                )}
                <ArrowUpRight />
              </a>
            )}
          </article>
        ) : (
          <Empty
            title={t("Chọn một nội dung", "Select a message")}
            detail={t(
              "Nội dung chi tiết sẽ hiển thị tại đây.",
              "Message details will appear here.",
            )}
          />
        )}
      </div>
      <div className="mt-5">
        <DemoNote />
      </div>
    </>
  );
}
export function Feed() {
  const { items, t, updateItem } = useCampus();
  const [category, setCategory] = useState("Tất cả");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(false);
  const [faculty, setFaculty] = useState("all");
  const [sort, setSort] = useState("new");
  const filtered = items
    .filter(
      (i) =>
        i.source.includes("HCMUS") &&
        (category === "Tất cả" || i.category === category) &&
        (!saved || i.saved) &&
        i.title.toLowerCase().includes(query.toLowerCase()) &&
        (faculty === "all" || i.source.includes("Khoa")),
    )
    .sort((a, b) => (sort === "new" ? a.id - b.id : b.id - a.id));
  return (
    <>
      <PageHeading
        title={t("Bảng tin đại học", "University Feed")}
        description={t(
          "Giữ kết nối với trường, khoa và những điều bạn quan tâm.",
          "Stay connected to your university, faculty and interests.",
        )}
      >
        <Button variant={saved ? "default" : "outline"} size="sm" onClick={() => setSaved(!saved)}>
          <Bookmark />
          {t("Đã lưu", "Saved")}
        </Button>
      </PageHeading>
      <div className="filter-bar">
        {["Tất cả", "Học vụ", "Học bổng", "Sự kiện"].map((c) => (
          <Button
            key={c}
            variant={category === c ? "default" : "ghost"}
            size="sm"
            onClick={() => setCategory(c)}
          >
            {c === "Tất cả" ? t("Tất cả", "All") : c}
          </Button>
        ))}
        <select
          className="form-input text-[10px]"
          value={faculty}
          onChange={(e) => setFaculty(e.target.value)}
          aria-label="Lọc khoa"
        >
          <option value="all">HCMUS · {t("Tất cả khoa", "All faculties")}</option>
          <option value="fit">{t("Khoa CNTT", "Faculty of IT")}</option>
        </select>
        <select
          className="form-input text-[10px]"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sắp xếp"
        >
          <option value="new">{t("Mới nhất", "Newest")}</option>
          <option value="old">{t("Cũ nhất", "Oldest")}</option>
        </select>
        <div className="content-search">
          <Search />
          <input
            aria-label="Tìm bảng tin"
            placeholder={t("Tìm thông báo…", "Search announcements…")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <div className="feed-grid">
        {filtered.map((item) => (
          <article className="panel feed-card" key={item.id}>
            <div className="flex items-center justify-between">
              <Pill
                tone={
                  item.category === "Học bổng"
                    ? "amber"
                    : item.category === "Sự kiện"
                      ? "violet"
                      : "blue"
                }
              >
                {item.category}
              </Pill>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Lưu ${item.title}`}
                onClick={() => updateItem(item.id, { saved: !item.saved })}
              >
                <Bookmark className={item.saved ? "fill-current text-primary" : ""} />
              </Button>
            </div>
            <h2>{item.title}</h2>
            <p>{item.summary}</p>
            <footer>
              <span>
                {item.source}
                <br />
                {item.date} · Demo
              </span>
              <a className="text-link" href={item.sourceUrl} target="_blank" rel="noreferrer">
                {t("Website nguồn", "Source website")}
                <ArrowUpRight />
              </a>
            </footer>
          </article>
        ))}
      </div>
      {filtered.length === 0 && (
        <Empty
          title={t("Chưa có thông báo phù hợp", "No matching announcements")}
          detail={t(
            "Thử một bộ lọc khác hoặc lưu một thông báo.",
            "Try a different filter or save an announcement.",
          )}
          icon={<Newspaper />}
        />
      )}
      <div className="mt-5">
        <DemoNote />
      </div>
    </>
  );
}
