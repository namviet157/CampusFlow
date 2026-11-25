import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import {
  initialItems,
  initialDeadlines,
  initialProfile,
  makeDemoTask,
  type Item,
  type Task,
  type Deadline,
  type Profile,
} from "./model";
interface Store {
  items: Item[];
  tasks: Task[];
  deadlines: Deadline[];
  profile: Profile;
  language: "vi" | "en";
  dark: boolean;
  setLanguage: (v: "vi" | "en") => void;
  setDark: (v: boolean) => void;
  updateProfile: (p: Profile) => void;
  updateItem: (id: number, patch: Partial<Item>) => void;
  runTask: (title: string) => Task;
  toggleDeadline: (id: number) => void;
  addDeadline: (title: string, date: string) => void;
  approveTask: (id: string) => void;
  t: (vi: string, en: string) => string;
  ready: boolean;
}
const Context = createContext<Store | null>(null);
export function CampusProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(initialItems);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [deadlines, setDeadlines] = useState(initialDeadlines);
  const [profile, setProfile] = useState(initialProfile);
  const [language, setLanguage] = useState<"vi" | "en">("vi");
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.lang = language;
  }, [dark, language]);
  const runTask = (title: string) => {
    const task = makeDemoTask(title, crypto.randomUUID(), new Date().toISOString());
    setTasks((prev) => [task, ...prev]);
    toast.success(language === "vi" ? "Đã tạo kết quả mô phỏng" : "Demo result created");
    return task;
  };
  const value: Store = {
    items,
    tasks,
    deadlines,
    profile,
    language,
    dark,
    setLanguage,
    setDark,
    ready,
    t: (vi, en) => (language === "vi" ? vi : en),
    updateProfile: (p) => {
      setProfile(p);
      toast.success("Đã cập nhật hồ sơ phiên demo");
    },
    updateItem: (id, patch) =>
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item))),
    runTask,
    toggleDeadline: (id) =>
      setDeadlines((prev) => prev.map((d) => (d.id === id ? { ...d, done: !d.done } : d))),
    addDeadline: (title, date) =>
      setDeadlines((prev) => [
        ...prev,
        {
          id: Date.now(),
          title,
          course: "Công việc cá nhân · Demo",
          date,
          day: date.slice(8),
          month: `TH${date.slice(5, 7)}`,
          priority: "medium",
          done: false,
        },
      ]),
    approveTask: (id) => {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? {
                ...task,
                status: "error",
                result:
                  "Không thể thực hiện: dịch vụ bên ngoài chưa kết nối. Không có hành động bên ngoài nào được thực hiện.",
              }
            : task,
        ),
      );
      toast.info("Chưa kết nối dịch vụ. Không có hành động bên ngoài.");
    },
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCampus() {
  const value = useContext(Context);
  if (!value) throw new Error("CampusProvider required");
  return value;
}
