import { useState, type ReactNode } from "react";
import { ArrowUpRight, CalendarDays, Inbox, Loader2, LockKeyhole, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth";
import { ApiError } from "@/lib/api/client";
import { Link } from "@tanstack/react-router";

function BootSplash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Đang khôi phục phiên làm việc…
      </div>
    </div>
  );
}

export function LoginScreen() {
  const { login } = useAuth();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="focus-auth">
      <div className="focus-auth-grid">
        <section className="focus-auth-card">
          <Link to="/welcome" className="focus-brand">
            <span><Zap size={21} fill="currentColor" aria-hidden="true" /></span>CampusFlow
          </Link>
          <h1>Chào mừng trở lại</h1>
          <p>Đăng nhập để mở bàn học của bạn.</p>
          <form
            className="focus-auth-form"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!password.trim() || busy) return;
              setBusy(true);
              setError(null);
              try {
                await login(password);
                setPassword("");
              } catch (cause) {
                setError(
                  cause instanceof ApiError
                    ? cause.status === 401
                      ? "Mật khẩu chưa đúng. Vui lòng thử lại."
                      : cause.detail
                    : "Không kết nối được máy chủ. Kiểm tra backend rồi thử lại.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Mật khẩu sinh viên
              <input
                type="password"
                autoComplete="current-password"
                autoFocus
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "login-error" : undefined}
              />
            </label>
            {error && (
              <p id="login-error" role="alert" className="focus-error">
                {error}
              </p>
            )}
            <Button type="submit" className="focus-auth-submit" disabled={busy || !password.trim()}>
              {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
              {busy ? "Đang đăng nhập…" : "Đăng nhập"}
            </Button>
          </form>

          <Link to="/welcome" className="focus-inline">
            Giới thiệu CampusFlow <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </section>

        <aside className="focus-auth-note">
          <h2>Bắt đầu từ việc hôm nay.</h2>
          <ul>
            <li><Inbox size={19} aria-hidden="true" /> Xem thư và kết quả AI cần duyệt.</li>
            <li><CalendarDays size={19} aria-hidden="true" /> Đối chiếu và xác nhận hạn trước khi thêm vào lịch.</li>
            <li><LockKeyhole size={19} aria-hidden="true" /> Thao tác trong CampusFlow không thay đổi thư Gmail.</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { status, retrySession } = useAuth();
  if (status === "loading") return <BootSplash />;
  if (status === "anonymous") return <LoginScreen />;
  if (status === "unavailable") {
    return <main className="mx-auto max-w-lg px-6 py-16">
      <h1 className="text-2xl font-bold">Chưa kết nối được CampusFlow</h1>
      <p className="my-4 text-muted-foreground">Kiểm tra kết nối hoặc dịch vụ máy chủ, rồi thử lại.</p>
      <Button onClick={retrySession}>Thử kết nối lại</Button>
    </main>;
  }
  return <>{children}</>;
}
