import { useState, type ReactNode } from "react";
import { Building2, GraduationCap, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth";
import { ApiError } from "@/lib/api/client";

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
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto grid w-full max-w-4xl gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <section className="panel p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="brand-symbol" aria-hidden="true">
              <Building2 />
            </span>
            <div>
              <div className="brand-name">
                CampusFlow<span className="text-primary">.</span>
              </div>
              <div className="brand-caption">AI OFFICE</div>
            </div>
          </div>
          <h1 className="mt-7 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Chào mừng trở lại
          </h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Đăng nhập để tiếp tục không gian học tập và đồng bộ công việc giữa Tổng quan, AI
            Workspace và Văn phòng AI.
          </p>

          <form
            className="mt-7 space-y-4"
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
            <label className="form-field">
              Mật khẩu sinh viên
              <input
                className="form-input"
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
              <p id="login-error" role="alert" className="text-xs font-semibold text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy || !password.trim()}>
              {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
              {busy ? "Đang đăng nhập…" : "Đăng nhập"}
            </Button>
          </form>

          <p className="mt-5 text-[11px] leading-relaxed text-muted-foreground">
            Phiên đăng nhập dùng cookie <strong>HttpOnly</strong> do máy chủ đặt. Không có token
            nào được lưu trong localStorage. Đăng xuất sẽ thu hồi phiên trên máy chủ.
          </p>
        </section>

        <aside className="panel p-6 sm:p-8">
          <span className="uni-logo">
            <GraduationCap className="size-5" />
          </span>
          <h2 className="mt-4 text-lg font-bold">Không gian của bạn</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li>• Công việc được xếp hàng bền vững trên máy chủ, không mất khi tải lại trang.</li>
            <li>• Kết quả do agent tạo ra cần bạn duyệt trước khi hoàn tất.</li>
            <li>• Dashboard, Workspace và Văn phòng AI đọc cùng một nguồn dữ liệu.</li>
            <li>• Gmail và hành động bên ngoài vẫn tắt cho đến khi được xác minh.</li>
          </ul>
          <p className="mt-6 text-[11px] leading-relaxed text-muted-foreground">
            Chế độ AI hiện tại do máy chủ quyết định. Khi chạy fixture, kết quả được gắn nhãn
            nguồn rõ ràng và không gọi dịch vụ bên ngoài.
          </p>
        </aside>
      </div>
    </div>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <BootSplash />;
  if (status === "anonymous") return <LoginScreen />;
  return <>{children}</>;
}
