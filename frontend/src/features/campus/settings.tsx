import { useState } from "react";
import {
  Settings2,
  GraduationCap,
  Mail,
  Globe,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Shield,
  Plus,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useCampus } from "./store";
import { PageHeading, Pill, DemoNote } from "./shared";
import { type Profile } from "./model";
function ProfileFields({ draft, setDraft }: { draft: Profile; setDraft: (p: Profile) => void }) {
  const { t } = useCampus();
  return (
    <div className="form-grid">
      {[
        { key: "name" as const, label: t("Tên hiển thị", "Display name") },
        { key: "university" as const, label: t("Trường đại học", "University") },
        { key: "faculty" as const, label: t("Khoa", "Faculty") },
        { key: "major" as const, label: t("Chuyên ngành", "Major") },
        { key: "year" as const, label: t("Năm học", "Academic year") },
        { key: "goal" as const, label: t("Mục tiêu nghề nghiệp", "Career goal") },
        { key: "skills" as const, label: t("Kỹ năng", "Skills") },
        { key: "location" as const, label: t("Địa điểm mong muốn", "Preferred location") },
      ].map((field) => (
        <label className="form-field" key={field.key}>
          {field.label}
          <input
            className="form-input"
            required
            value={draft[field.key]}
            onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
          />
        </label>
      ))}
    </div>
  );
}
export function Settings() {
  const {
    profile,
    updateProfile,
    t,
    language,
    setLanguage,
    isLive,
    aiMode,
    modeLabel,
    streamConnected,
    signOut,
  } = useCampus();
  const [draft, setDraft] = useState(profile);
  const [notify, setNotify] = useState(true);
  const [onboarding, setOnboarding] = useState(false);
  const [sites, setSites] = useState(["https://hcmus.edu.vn/", "https://www.fit.hcmus.edu.vn/"]);
  const [url, setUrl] = useState("");
  return (
    <>
      <PageHeading
        title={t("Cài đặt cá nhân", "Personal settings")}
        description={t(
          "Một không gian phù hợp với bạn, từ những điều nhỏ nhất.",
          "Make your workspace yours, down to the little details.",
        )}
      >
        <Button variant="outline" size="sm" onClick={() => setOnboarding(true)}>
          <Sparkles />
          {t("Thiết lập ban đầu", "Onboarding")}
        </Button>
      </PageHeading>
      <div className="settings-layout">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfile(draft);
          }}
        >
          <section className="settings-section">
            <h2 className="flex items-center gap-2">
              <GraduationCap className="size-4" />
              {t("Hồ sơ sinh viên", "Student profile")}
            </h2>
            <ProfileFields draft={draft} setDraft={setDraft} />
            <Button className="mt-5" type="submit">
              <Check />
              {t("Lưu thay đổi", "Save changes")}
            </Button>
            <p className="initial-note mt-3">
              {t(
                "Thay đổi được giữ trong phiên demo; tải lại trang sẽ đặt lại dữ liệu.",
                "Changes last for this demo session; refreshing resets them.",
              )}
            </p>
          </section>
        </form>
        <section className="settings-section">
          <h2>{t("Sở thích & chủ đề quan tâm", "Interests & topics")}</h2>
          <div className="flex flex-wrap gap-2">
            {[
              "AI & Machine Learning",
              "Thực tập",
              "Học bổng",
              "Nghiên cứu",
              "Sự kiện",
              "LLM & RAG",
            ].map((topic) => (
              <Button
                key={topic}
                variant={draft.interests.includes(topic) ? "default" : "outline"}
                size="sm"
                onClick={() =>
                  setDraft({
                    ...draft,
                    interests: draft.interests.includes(topic)
                      ? draft.interests.filter((s) => s !== topic)
                      : [...draft.interests, topic],
                  })
                }
              >
                {topic}
              </Button>
            ))}
          </div>
        </section>
        <section className="settings-section">
          <h2>{t("Dịch vụ & nguồn thông tin", "Services & information sources")}</h2>
          <div className="integration-row">
            <div>
              <strong className="flex items-center gap-2">
                <Mail className="size-4" />
                Gmail
              </strong>
              <p>
                {t(
                  "Chưa cấp quyền đọc email. Không có email thật được truy cập.",
                  "No email permission granted. No real emails accessed.",
                )}
              </p>
            </div>
            <Pill tone="amber">{t("Chưa kết nối", "Not connected")}</Pill>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                toast.info(
                  "Gmail chưa khả dụng trong demo. Cần kết nối OAuth qua máy chủ trước khi sử dụng.",
                )
              }
            >
              {t("Kết nối Gmail", "Connect Gmail")}
            </Button>
          </div>
          <div className="integration-row">
            <div>
              <strong>FastAPI / worker / n8n</strong>
              <p>
                {isLive
                  ? t(
                      "Phiên API đã xác thực. Trạng thái worker và n8n chưa được kiểm tra tự động.",
                      "API session authenticated. Worker and n8n health are not automatically checked.",
                    )
                  : t(
                      "Chưa cấu hình máy chủ. Chỉ có hợp đồng tích hợp và mô phỏng.",
                      "Server not configured. Integration contracts and simulation only.",
                    )}
              </p>
            </div>
            <Pill tone={isLive ? "green" : "amber"}>
              {isLive ? t("API đã kết nối", "API connected") : t("Chưa kết nối", "Not connected")}
            </Pill>
          </div>
          <div className="mt-5">
            <label className="form-field">
              {t("Website theo dõi · cấu hình demo", "Monitored websites · demo configuration")}
              <div className="flex gap-2">
                <input
                  className="form-input flex-1"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…"
                  aria-label="Website theo dõi"
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Thêm nguồn"
                  onClick={() => {
                    try {
                      const parsed = new URL(url);
                      if (!["https:", "http:"].includes(parsed.protocol)) throw new Error();
                      setSites([...sites, url]);
                      setUrl("");
                      toast.success("Đã thêm nguồn vào cấu hình demo; chưa quét website.");
                    } catch {
                      toast.error("Vui lòng nhập một địa chỉ website hợp lệ.");
                    }
                  }}
                >
                  <Plus />
                </Button>
              </div>
            </label>
            {sites.map((site) => (
              <div key={site} className="integration-row">
                <span className="text-xs break-all">{site}</span>
                <Pill>Demo</Pill>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSites(sites.filter((s) => s !== site))}
                >
                  {t("Xóa", "Remove")}
                </Button>
              </div>
            ))}
          </div>
        </section>
        <section className="settings-section">
          <h2>{t("Tùy chọn không gian", "Workspace preferences")}</h2>
          <div className="integration-row">
            <div>
              <strong>{t("Ngôn ngữ", "Language")}</strong>
            </div>
            <select
              className="form-input"
              aria-label="Ngôn ngữ"
              value={language}
              onChange={(e) => setLanguage(e.target.value === "en" ? "en" : "vi")}
            >
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="integration-row">
            <div>
              <strong>{t("Thông báo trong ứng dụng", "In-app notifications")}</strong>
              <p>
                {t(
                  "Tùy chọn demo; không gửi thông báo thật.",
                  "Demo preference; no actual notifications sent.",
                )}
              </p>
            </div>
            <Switch checked={notify} onCheckedChange={setNotify} aria-label="Bật thông báo" />
          </div>
        </section>
        <section className="settings-section">
          <h2 className="flex items-center gap-2">
            <Shield className="size-4" />
            {t("Phiên đăng nhập", "Sign-in session")}
          </h2>
          <div className="integration-row">
            <div>
              <strong>{isLive ? "CampusFlow API" : t("Demo trong bộ nhớ", "In-memory demo")}</strong>
              <p>
                {isLive
                  ? t(
                      `Cookie HttpOnly · AI ${aiMode ?? "unknown"} · SSE ${streamConnected ? "đã kết nối" : "đang kết nối lại"}`,
                      `HttpOnly cookie · AI ${aiMode ?? "unknown"} · SSE ${streamConnected ? "connected" : "reconnecting"}`,
                    )
                  : t(
                      "Không có máy chủ nào được gọi. Dữ liệu chỉ tồn tại trong tab này.",
                      "No server is called. Data lives only in this tab.",
                    )}
              </p>
            </div>
            <Pill tone={isLive ? "green" : "amber"}>{modeLabel}</Pill>
          </div>
          {isLive && (
            <Button variant="outline" className="mt-4" onClick={() => void signOut()}>
              <LogOut />
              {t("Đăng xuất", "Sign out")}
            </Button>
          )}
          <p className="initial-note mt-3">
            {t(
              "Phiên được khôi phục bằng cookie HttpOnly; không có token nào trong localStorage.",
              "The session is restored from an HttpOnly cookie; no token is kept in localStorage.",
            )}
          </p>
        </section>
        <section className="settings-section">
          <h2 className="flex gap-2 items-center">
            <Shield className="size-4" />
            {t("Quyền riêng tư", "Privacy")}
          </h2>
          <p className="initial-note">
            {t(
              "Demo không truy cập Gmail, không gửi email, không tạo lịch bên ngoài. Tất cả nội dung được lưu tạm trong bộ nhớ phiên. Không có thông tin được gửi đến AI hay dịch vụ bên ngoài.",
              "The demo does not access Gmail, send emails or create external calendar events. All state is temporary in-session memory. No personal data is sent to AI or external services.",
            )}
          </p>
        </section>
        <DemoNote />
      </div>
      <Onboarding open={onboarding} onClose={() => setOnboarding(false)} />
    </>
  );
}
export function Onboarding({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile, updateProfile, t } = useCampus();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(profile);
  const [topics, setTopics] = useState(profile.interests);
  const titles = [
    t("Chào mừng đến CampusFlow", "Welcome to CampusFlow"),
    t("Điều gì khiến bạn hứng thú?", "What interests you?"),
    t("Bạn muốn đi đến đâu?", "Where do you want to go?"),
    t("Thông tin luôn trong tầm tay", "Keep information close"),
    t("Gặp đội ngũ AI của bạn", "Meet your AI team"),
  ];
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="onboarding-step">
          {t("Bước", "Step")} {step + 1}/5
        </div>
        <DialogTitle>{titles[step]}</DialogTitle>
        <DialogDescription>
          {t(
            "Cá nhân hóa không gian học tập của bạn. Các lựa chọn được lưu trong phiên demo.",
            "Personalize your student workspace. Choices are saved in this demo session.",
          )}
        </DialogDescription>
        <div className="onboarding-progress">
          {titles.map((_, i) => (
            <span key={i} className={i <= step ? "done" : ""} />
          ))}
        </div>
        {step === 0 && <ProfileFields draft={draft} setDraft={setDraft} />}{" "}
        {step === 1 && (
          <div className="flex flex-wrap gap-3 py-4">
            {[
              "AI & Machine Learning",
              "Thực tập",
              "Học bổng",
              "Nghiên cứu",
              "Sự kiện",
              "LLM & RAG",
            ].map((topic) => (
              <Button
                key={topic}
                variant={topics.includes(topic) ? "default" : "outline"}
                onClick={() =>
                  setTopics(
                    topics.includes(topic) ? topics.filter((v) => v !== topic) : [...topics, topic],
                  )
                }
              >
                {topic}
              </Button>
            ))}
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <label className="form-field">
              {t("Vai trò mong muốn", "Desired role")}
              <input
                className="form-input"
                value={draft.goal}
                onChange={(e) => setDraft({ ...draft, goal: e.target.value })}
              />
            </label>
            <label className="form-field">
              {t("Kỹ năng của bạn", "Your skills")}
              <input
                className="form-input"
                value={draft.skills}
                onChange={(e) => setDraft({ ...draft, skills: e.target.value })}
              />
            </label>
            <label className="form-field">
              {t("Địa điểm mong muốn", "Preferred location")}
              <input
                className="form-input"
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              />
            </label>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-4 py-4">
            <div className="flex justify-between">
              <strong>Gmail</strong>
              <Pill tone="amber">{t("Chưa kết nối", "Not connected")}</Pill>
            </div>
            <p className="initial-note">
              {t(
                "Bạn có thể thêm website ở Cài đặt. Kết nối Gmail và thông báo thật chưa khả dụng trong demo.",
                "Add websites in Settings. Real Gmail and notification connections are not available in the demo.",
              )}
            </p>
            <Pill>hcmus.edu.vn</Pill> <Pill>fit.hcmus.edu.vn</Pill>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-4 py-4">
            {["Flow · Supervisor", "Milo · Mail Agent", "Nova · Academic Agent"].map((name) => (
              <div className="flex items-center justify-between" key={name}>
                <span>{name}</span>
                <Pill tone="green">{t("Mô phỏng sẵn sàng", "Simulation ready")}</Pill>
              </div>
            ))}
            <p className="initial-note">
              {t(
                "Career, Schedule, Research và Report đang được lên kế hoạch.",
                "Career, Schedule, Research and Report agents are planned.",
              )}
            </p>
          </div>
        )}
        <div className="flex justify-between gap-4 mt-5">
          <Button variant="ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>
            <ArrowLeft />
            {step === 0 ? t("Để sau", "Later") : t("Quay lại", "Back")}
          </Button>
          <Button
            onClick={() => {
              if (step < 4) setStep(step + 1);
              else {
                updateProfile({ ...draft, interests: topics });
                setStep(0);
                onClose();
              }
            }}
          >
            {step === 4 ? t("Vào không gian", "Enter workspace") : t("Tiếp tục", "Continue")}
            <ArrowRight />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
