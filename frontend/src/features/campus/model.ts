export type AgentId =
  "supervisor" | "mail" | "academic" | "career" | "schedule" | "research" | "report";
export type TaskStatus = "completed" | "waiting_approval" | "error";
export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  english: string;
  enabled: boolean;
  tone: string;
  initials: string;
}
export interface Task {
  id: string;
  title: string;
  agentId: AgentId;
  status: TaskStatus;
  result: string;
  createdAt: string;
  steps: string[];
  demo: true;
}
export interface Item {
  id: number;
  title: string;
  category: string;
  source: string;
  sourceUrl: string;
  summary: string;
  date: string;
  important: boolean;
  read: boolean;
  archived: boolean;
  saved: boolean;
}
export interface Deadline {
  id: number;
  title: string;
  course: string;
  date: string;
  day: string;
  month: string;
  priority: "high" | "medium" | "low";
  done: boolean;
}
export interface Profile {
  name: string;
  university: string;
  faculty: string;
  major: string;
  year: string;
  goal: string;
  skills: string;
  interests: string[];
  location: string;
}
export const agents: Agent[] = [
  {
    id: "supervisor",
    name: "Flow",
    role: "Điều phối viên",
    english: "Supervisor Agent",
    enabled: true,
    tone: "violet",
    initials: "F",
  },
  {
    id: "mail",
    name: "Milo",
    role: "Trợ lý hộp thư",
    english: "Mail Agent",
    enabled: true,
    tone: "blue",
    initials: "M",
  },
  {
    id: "academic",
    name: "Nova",
    role: "Trợ lý học vụ",
    english: "Academic Agent",
    enabled: true,
    tone: "green",
    initials: "N",
  },
  {
    id: "career",
    name: "Scout",
    role: "Trợ lý nghề nghiệp",
    english: "Career Agent",
    enabled: false,
    tone: "amber",
    initials: "S",
  },
  {
    id: "schedule",
    name: "Tick",
    role: "Trợ lý lịch trình",
    english: "Schedule Agent",
    enabled: false,
    tone: "pink",
    initials: "T",
  },
  {
    id: "research",
    name: "Atlas",
    role: "Trợ lý nghiên cứu",
    english: "Research Agent",
    enabled: false,
    tone: "blue",
    initials: "A",
  },
  {
    id: "report",
    name: "Echo",
    role: "Trợ lý báo cáo",
    english: "Report Agent",
    enabled: false,
    tone: "violet",
    initials: "E",
  },
];
export const initialProfile: Profile = {
  name: "Minh Anh",
  university: "HCMUS",
  faculty: "Công nghệ thông tin",
  major: "Khoa học máy tính",
  year: "4",
  goal: "AI Engineer",
  skills: "Python, PyTorch, Machine Learning, RAG",
  interests: ["AI & Machine Learning", "Thực tập", "Học bổng"],
  location: "TP. Hồ Chí Minh",
};
export const initialItems: Item[] = [
  {
    id: 1,
    title: "Đăng ký học phần học kỳ II, năm học 2026–2027",
    category: "Học vụ",
    source: "Phòng Đào tạo · HCMUS",
    sourceUrl: "https://hcmus.edu.vn/",
    summary:
      "Dữ liệu minh họa: đợt đăng ký học phần dự kiến mở vào tuần tới. Chuẩn bị kế hoạch môn học và kiểm tra điều kiện tiên quyết. Đây không phải thông báo thật của trường.",
    date: "24/11/2026",
    important: true,
    read: false,
    archived: false,
    saved: false,
  },
  {
    id: 2,
    title: "Học bổng khuyến khích học tập dành cho sinh viên",
    category: "Học bổng",
    source: "Phòng Công tác Sinh viên · HCMUS",
    sourceUrl: "https://hcmus.edu.vn/",
    summary:
      "Dữ liệu minh họa về hồ sơ học bổng: bảng điểm, minh chứng hoạt động và đơn đăng ký. Hãy xem website trường để kiểm tra thông tin chính thức.",
    date: "24/11/2026",
    important: true,
    read: false,
    archived: false,
    saved: false,
  },
  {
    id: 3,
    title: "Seminar: Large Language Models & ứng dụng thực tiễn",
    category: "Sự kiện",
    source: "Khoa CNTT · HCMUS",
    sourceUrl: "https://www.fit.hcmus.edu.vn/",
    summary:
      "Seminar minh họa về LLM, RAG và ứng dụng trong giáo dục. Chưa có sự kiện thật được xác nhận hoặc lịch tổ chức.",
    date: "23/11/2026",
    important: false,
    read: false,
    archived: false,
    saved: false,
  },
  {
    id: 4,
    title: "Nộp báo cáo đồ án Machine Learning",
    category: "Bài tập",
    source: "Giảng viên · Email minh họa",
    sourceUrl: "",
    summary:
      "Email mẫu: hoàn thành báo cáo thí nghiệm, so sánh mô hình và đính kèm mã nguồn. Deadline trong dữ liệu demo: 26/11/2026.",
    date: "23/11/2026",
    important: true,
    read: false,
    archived: false,
    saved: false,
  },
  {
    id: 5,
    title: "Tài liệu tham khảo cho môn Khai phá dữ liệu",
    category: "Giảng viên",
    source: "Giảng viên · Email minh họa",
    sourceUrl: "",
    summary:
      "Email mẫu: bộ tài liệu về clustering, classification và đánh giá mô hình để chuẩn bị cho bài thực hành tiếp theo.",
    date: "22/11/2026",
    important: false,
    read: true,
    archived: false,
    saved: false,
  },
];
export const initialDeadlines: Deadline[] = [
  {
    id: 1,
    title: "Báo cáo đồ án Machine Learning",
    course: "CS420 · Đồ án cuối kỳ",
    date: "2026-11-26",
    day: "26",
    month: "TH11",
    priority: "high",
    done: false,
  },
  {
    id: 2,
    title: "Đăng ký học phần học kỳ II",
    course: "Phòng Đào tạo · HCMUS",
    date: "2026-11-28",
    day: "28",
    month: "TH11",
    priority: "medium",
    done: false,
  },
  {
    id: 3,
    title: "Bài tập Khai phá dữ liệu",
    course: "CS315 · Bài tập tuần 10",
    date: "2026-11-30",
    day: "30",
    month: "TH11",
    priority: "low",
    done: false,
  },
];
export function resolveAgent(title: string): AgentId {
  const s = title.toLowerCase();
  if (s.includes("email") || s.includes("mail") || s.includes("hộp thư")) return "mail";
  if (s.includes("thông báo") || s.includes("học vụ") || s.includes("khoa")) return "academic";
  return "supervisor";
}
export function makeDemoTask(title: string, id: string, createdAt: string): Task {
  const agentId = resolveAgent(title);
  const external = /gửi|send|calendar|lịch google|delete|xóa/i.test(title);
  return {
    id,
    title,
    agentId,
    status: external ? "waiting_approval" : "completed",
    createdAt,
    demo: true,
    steps: [
      "Đọc yêu cầu và chọn trợ lý",
      "Tra cứu dữ liệu minh họa trong CampusFlow",
      "Tổng hợp kết quả từ dữ liệu demo",
    ],
    result: external
      ? "Yêu cầu này cần quyền truy cập dịch vụ bên ngoài. Chế độ demo không gửi email, xóa dữ liệu hay tạo lịch bên ngoài."
      : "Đã tổng hợp dữ liệu minh họa: 3 nội dung quan trọng cần xem, báo cáo Machine Learning ngày 26/11 và đăng ký học phần ngày 28/11. Nguồn: 5 bản ghi demo trong CampusFlow. Chưa truy cập Gmail hay website trực tiếp.",
  };
}
export const apiContracts = {
  agents: "/api/v1/agents",
  tasks: "/api/v1/tasks",
  events: "/api/v1/events/stream",
  items: "/api/v1/items",
  sources: "/api/v1/sources",
  notifications: "/api/v1/notifications",
  automations: "/api/v1/automations",
  briefing: "/api/v1/briefings/today",
} as const;
export interface CampusApi {
  getAgents(): Promise<Agent[]>;
  getItems(): Promise<Item[]>;
  getTasks(): Promise<Task[]>;
  getTask(id: string): Promise<Task | undefined>;
  createTask(title: string): Promise<Task>;
}
export class FastApiAdapter implements CampusApi {
  constructor(private baseUrl: string) {}
  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      credentials: "include",
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
    if (!response.ok) throw new Error(`API ${response.status}`);
    return response.json() as Promise<T>;
  }
  getAgents() {
    return this.request<Agent[]>(apiContracts.agents);
  }
  getItems() {
    return this.request<Item[]>(apiContracts.items);
  }
  getTasks() {
    return this.request<Task[]>(apiContracts.tasks);
  }
  getTask(id: string) {
    return this.request<Task>(`${apiContracts.tasks}/${encodeURIComponent(id)}`);
  }
  createTask(title: string) {
    return this.request<Task>(apiContracts.tasks, {
      method: "POST",
      body: JSON.stringify({ title }),
    });
  }
}
export function metadata(title: string) {
  const description = `${title} — CampusFlow AI Office, không gian học tập cá nhân với đội ngũ trợ lý AI.`;
  return {
    meta: [
      { title: `${title} | CampusFlow AI Office` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | CampusFlow AI Office` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
