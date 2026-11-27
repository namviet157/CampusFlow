import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  Inbox,
  Layers3,
  Link2,
  LockKeyhole,
  ScanLine,
  Sparkles,
  Zap,
} from "lucide-react";
import css from "../welcome.css?url";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "CampusFlow — Mở ngày, rõ việc" },
      {
        name: "description",
        content:
          "Không gian học tập riêng để xem thư, xác nhận hạn và duyệt kết quả AI theo nguồn.",
      },
    ],
    links: [{ rel: "stylesheet", href: css }],
  }),
  component: Welcome,
});

const features = [
  {
    Icon: Inbox,
    title: "Hộp thư có nguồn",
    text: "Tìm theo tiêu đề hoặc người gửi. Xem tóm tắt, việc nên làm và mở thư gốc khi có liên kết.",
  },
  {
    Icon: CalendarDays,
    title: "Lịch do bạn xác nhận",
    text: "Đối chiếu hạn với nguồn, xem dấu vết gia hạn rồi chọn ngày đưa vào lịch CampusFlow.",
  },
  {
    Icon: Sparkles,
    title: "AI có kết quả để duyệt",
    text: "Xem AI đã xử lý gì, lúc nào và từ đâu. Duyệt bản tóm tắt và đánh dấu đã làm xong là hai thao tác riêng.",
  },
];

const steps = [
  {
    title: "Nhận từ nguồn",
    text: "Thư đã được nhập hiện trong Hộp thư cùng người gửi, thời điểm nhận và liên kết nếu có.",
  },
  {
    title: "Đọc phần cần thiết",
    text: "Xem tóm tắt, hành động đề xuất và các mốc ngày được nêu trong nguồn.",
  },
  {
    title: "Chốt việc cần làm",
    text: "Duyệt kết quả AI hoặc xác nhận ngày vào lịch. Bạn đánh dấu hoàn thành khi đã làm xong việc.",
  },
];

function Brand() {
  return (
    <a className="welcome-brand" href="#dau-trang">
      <span>
        <Zap size={23} fill="currentColor" aria-hidden="true" />
      </span>
      CampusFlow
    </a>
  );
}

function WorkspaceLink({ label = "Mở không gian học tập" }: { label?: string }) {
  return (
    <Link to="/" className="welcome-button welcome-button-dark">
      {label}
      <ArrowRight size={18} aria-hidden="true" />
    </Link>
  );
}

function Preview() {
  return (
    <figure className="welcome-preview">
      <div className="welcome-preview-bar">
        <span className="welcome-browser-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <figcaption>Xem trước bố cục</figcaption>
        <LockKeyhole size={15} aria-hidden="true" />
      </div>
      <div className="welcome-preview-body">
        <div className="welcome-preview-rail" aria-hidden="true">
          <Zap size={22} />
          <Layers3 size={20} />
          <Inbox size={20} />
          <CalendarDays size={20} />
        </div>
        <div className="welcome-preview-sheet">
          <div className="welcome-preview-title">
            <span>Bàn học cá nhân</span>
            <strong>Tập trung hôm nay</strong>
          </div>
          <div className="welcome-preview-panels">
            <div className="welcome-preview-inbox">
              <Inbox size={21} aria-hidden="true" />
              <strong>Cần bạn xem</strong>
              <div className="welcome-preview-lines" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
            </div>
            <div className="welcome-preview-calendar">
              <CalendarDays size={21} aria-hidden="true" />
              <strong>Hạn cần xác nhận</strong>
              <div className="welcome-preview-days" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
          <div className="welcome-preview-review">
            <ClipboardCheck size={18} aria-hidden="true" /> Quyết định vẫn là của bạn
          </div>
        </div>
      </div>
    </figure>
  );
}

function Welcome() {
  return (
    <div id="dau-trang" className="welcome">
      <a className="welcome-skip" href="#gioi-thieu">
        Bỏ qua điều hướng
      </a>
      <header className="welcome-header">
        <div className="welcome-wrap welcome-header-inner">
          <Brand />
          <nav aria-label="Giới thiệu CampusFlow">
            <a href="#tinh-nang">Tính năng</a>
            <a href="#cach-dung">Cách dùng</a>
            <a href="#quyen-rieng-tu">Riêng tư</a>
          </nav>
          <WorkspaceLink label="Vào CampusFlow" />
        </div>
      </header>
      <main id="gioi-thieu">
        <section className="welcome-cover">
          <div className="welcome-wrap welcome-hero">
            <div>
              <h1>Bàn học của bạn, trong một trang.</h1>
              <p className="welcome-lede">
                Biết thư nào cần xem, việc nào sắp đến hạn và AI đã xử lý gì. Mọi thứ về chung một
                bàn học.
              </p>
              <div className="welcome-actions">
                <WorkspaceLink />
                <a href="#cach-dung" className="welcome-button">
                  Xem cách dùng <ArrowDown size={17} aria-hidden="true" />
                </a>
              </div>
            </div>
            <Preview />
          </div>
        </section>
        <section id="tinh-nang" className="welcome-section">
          <div className="welcome-wrap">
            <h2>Ba nơi để xử lý một việc.</h2>
            <div className="welcome-grid">
              {features.map(({ Icon, title, text }) => (
                <article className="welcome-card" key={title}>
                  <div className="welcome-card-icon">
                    <Icon aria-hidden="true" />
                  </div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="cach-dung" className="welcome-dark welcome-section">
          <div className="welcome-wrap">
            <h2>Từ thư đến việc cần làm.</h2>
            <ol className="welcome-steps">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span>{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section id="quyen-rieng-tu" className="welcome-section">
          <div className="welcome-wrap">
            <h2>Rõ nguồn. Rõ quyền.</h2>
            <div className="welcome-grid welcome-principles">
              <article className="welcome-card">
                <LockKeyhole aria-hidden="true" />
                <h3>Gmail chỉ đọc</h3>
                <p>Đọc, lưu trữ hoặc đánh dấu trong CampusFlow không đổi thư hay nhãn Gmail.</p>
              </article>
              <article className="welcome-card">
                <Link2 aria-hidden="true" />
                <h3>Kết quả có xuất xứ</h3>
                <p>Ngày tiếp nhận và nguồn được hiển thị để bạn biết có thể đối chiếu ở đâu.</p>
              </article>
              <article className="welcome-card">
                <ScanLine aria-hidden="true" />
                <h3>Lịch lưu trong CampusFlow</h3>
                <p>Chỉ thêm hạn sau khi bạn xác nhận. Không tự tạo sự kiện Google Calendar.</p>
              </article>
            </div>
          </div>
        </section>
        <section className="welcome-cover welcome-section welcome-final">
          <div className="welcome-wrap">
            <h2>Bắt đầu từ việc hôm nay.</h2>
            <WorkspaceLink />
          </div>
        </section>
      </main>
      <footer className="welcome-dark">
        <div className="welcome-wrap welcome-footer">
          <div>
            <Brand />
            <p>Không gian học tập cá nhân.</p>
          </div>
          <div>
            <h3>Khám phá</h3>
            <a href="#tinh-nang">Tính năng</a>
            <a href="#cach-dung">Cách dùng</a>
          </div>
          <div>
            <h3>Bàn học</h3>
            <Link to="/">Tổng quan</Link>
            <Link to="/inbox">Hộp thư</Link>
          </div>
          <div>
            <h3>Quyền kiểm soát</h3>
            <a href="#quyen-rieng-tu">Dữ liệu và quyền riêng tư</a>
            <Link to="/automations">Trạng thái nguồn</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
