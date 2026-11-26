import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api/client";
import { isLiveMode } from "@/lib/api/config";
import { runEventStream, type TaskEvent } from "@/lib/api/events";
import type { TaskView } from "@/lib/api/types";
import { useAuth } from "@/features/auth/auth";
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
import { mapTask } from "./task";

interface Store {
  items: Item[];
  tasks: Task[];
  deadlines: Deadline[];
  profile: Profile;
  language: "vi" | "en";
  dark: boolean;
  isLive: boolean;
  aiMode: string | null;
  modeLabel: string;
  streamConnected: boolean;
  tasksLoading: boolean;
  tasksError: string | null;
  setLanguage: (v: "vi" | "en") => void;
  setDark: (v: boolean) => void;
  updateProfile: (p: Profile) => void;
  updateItem: (id: number, patch: Partial<Item>) => void;
  runTask: (title: string) => void;
  toggleDeadline: (id: number) => void;
  addDeadline: (title: string, date: string) => void;
  approveTask: (id: string) => void;
  rejectTask: (id: string) => void;
  cancelTask: (id: string) => void;
  retryTask: (id: string) => void;
  refreshTasks: () => void;
  signOut: () => Promise<void>;
  t: (vi: string, en: string) => string;
  ready: boolean;
}

const Context = createContext<Store | null>(null);
const TASK_KEY = ["tasks", "list"] as const;

function errorText(error: unknown, language: "vi" | "en") {
  if (error instanceof ApiError) return error.detail;
  return language === "vi"
    ? "Không kết nối được máy chủ. Vui lòng thử lại."
    : "Could not reach the server. Please try again.";
}

export function CampusProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState(initialItems);
  const [demoTasks, setDemoTasks] = useState<Task[]>([]);
  const [deadlines, setDeadlines] = useState(initialDeadlines);
  const [profile, setProfile] = useState(initialProfile);
  const [language, setLanguage] = useState<"vi" | "en">("vi");
  const [dark, setDark] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.lang = language;
  }, [dark, language]);

  const canQueryTasks = isLiveMode && mounted && auth.status === "authenticated";
  const taskQuery = useQuery({
    queryKey: TASK_KEY,
    queryFn: () => api.listTasks(),
    enabled: canQueryTasks,
    retry: 1,
    // Reconciliation fallback when the event stream is down.
    refetchInterval: streamConnected ? false : 5_000,
    refetchOnWindowFocus: true,
  });

  const applyEvent = useCallback(
    (event: TaskEvent) => {
      if (!event.task_id || !event.state) return;
      queryClient.setQueryData<TaskView[]>(TASK_KEY, (previous) =>
        previous?.map((task) =>
          task.id === event.task_id
            ? { ...task, state: event.state!, updated_at: new Date().toISOString() }
            : task,
        ),
      );
      // Fetch unknown tasks too (for example tasks ingested by n8n). The list
      // remains authoritative for analysis, job metadata and ordering.
      void queryClient.invalidateQueries({ queryKey: TASK_KEY });
    },
    [queryClient],
  );

  useEffect(() => {
    if (!canQueryTasks) return;
    const controller = new AbortController();
    void runEventStream({
      signal: controller.signal,
      onStatus: (connected) => {
        setStreamConnected(connected);
        if (connected) void queryClient.invalidateQueries({ queryKey: TASK_KEY });
      },
      onUnauthorized: () => window.dispatchEvent(new Event("campusflow:unauthorized")),
      onEvent: applyEvent,
    });
    return () => {
      controller.abort();
      setStreamConnected(false);
    };
  }, [canQueryTasks, applyEvent, queryClient]);

  const refreshTasks = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TASK_KEY });
  }, [queryClient]);

  const createMutation = useMutation({
    mutationFn: (title: string) => api.createTask(title, crypto.randomUUID()),
    onSuccess: () => {
      refreshTasks();
      toast.success(
        language === "vi" ? "Đã gửi yêu cầu tới worker" : "Task queued on the server",
      );
    },
    onError: (error) => toast.error(errorText(error, language)),
  });

  const decisionMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }) =>
      api.decideTask(id, decision),
    onSuccess: (task) => {
      queryClient.setQueryData<TaskView[]>(TASK_KEY, (previous) =>
        previous?.map((item) => (item.id === task.id ? task : item)),
      );
      refreshTasks();
      toast.success(
        task.state === "completed"
          ? language === "vi"
            ? "Đã duyệt và hoàn tất công việc"
            : "Task approved and completed"
          : language === "vi"
            ? "Đã từ chối kết quả"
            : "Result rejected",
      );
    },
    onError: (error) => toast.error(errorText(error, language)),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.cancelTask(id),
    onSuccess: () => {
      refreshTasks();
      toast.info(language === "vi" ? "Đã hủy công việc" : "Task cancelled");
    },
    onError: (error) => toast.error(errorText(error, language)),
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => api.retryTask(id),
    onSuccess: () => {
      refreshTasks();
      toast.info(language === "vi" ? "Đã đưa công việc trở lại hàng đợi" : "Task queued again");
    },
    onError: (error) => toast.error(errorText(error, language)),
  });

  const runTask = (title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    if (isLiveMode) {
      if (auth.status !== "authenticated") {
        toast.error(language === "vi" ? "Vui lòng đăng nhập lại" : "Please sign in again");
        return;
      }
      createMutation.mutate(trimmed);
      return;
    }
    const task = makeDemoTask(trimmed, crypto.randomUUID(), new Date().toISOString());
    setDemoTasks((previous) => [task, ...previous]);
    toast.success(language === "vi" ? "Đã tạo kết quả mô phỏng" : "Demo result created");
  };

  const decideLive = (id: string, decision: "approve" | "reject") => {
    if (auth.status !== "authenticated") {
      toast.error(language === "vi" ? "Vui lòng đăng nhập lại" : "Please sign in again");
      return;
    }
    decisionMutation.mutate({ id, decision });
  };

  const tasks = isLiveMode ? (taskQuery.data ?? []).map(mapTask) : demoTasks;
  const modeLabel = !isLiveMode
    ? "Demo"
    : auth.aiMode === "fixture"
      ? language === "vi"
        ? "Fixture"
        : "Fixture"
      : "Live";

  const value: Store = {
    items,
    tasks,
    deadlines,
    profile,
    language,
    dark,
    isLive: isLiveMode,
    aiMode: auth.aiMode,
    modeLabel,
    streamConnected,
    tasksLoading:
      isLiveMode && auth.status !== "anonymous" && (auth.status === "loading" || taskQuery.isPending),
    tasksError: taskQuery.error ? errorText(taskQuery.error, language) : null,
    setLanguage,
    setDark,
    ready: mounted,
    t: (vi, en) => (language === "vi" ? vi : en),
    updateProfile: (next) => {
      setProfile(next);
      toast.success(
        language === "vi" ? "Đã cập nhật hồ sơ phiên" : "Session profile updated",
      );
    },
    updateItem: (id, patch) =>
      setItems((previous) =>
        previous.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      ),
    runTask,
    toggleDeadline: (id) =>
      setDeadlines((previous) =>
        previous.map((deadline) =>
          deadline.id === id ? { ...deadline, done: !deadline.done } : deadline,
        ),
      ),
    addDeadline: (title, date) =>
      setDeadlines((previous) => [
        ...previous,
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
      if (isLiveMode) {
        decideLive(id, "approve");
        return;
      }
      setDemoTasks((previous) =>
        previous.map((task) =>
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
    rejectTask: (id) => {
      if (isLiveMode) {
        decideLive(id, "reject");
        return;
      }
      setDemoTasks((previous) =>
        previous.map((task) => (task.id === id ? { ...task, status: "rejected" } : task)),
      );
      toast.info("Đã từ chối kết quả mô phỏng.");
    },
    cancelTask: (id) => {
      if (isLiveMode) {
        cancelMutation.mutate(id);
        return;
      }
      setDemoTasks((previous) =>
        previous.map((task) => (task.id === id ? { ...task, status: "cancelled" } : task)),
      );
      toast.info("Đã hủy công việc mô phỏng.");
    },
    retryTask: (id) => {
      if (isLiveMode) {
        retryMutation.mutate(id);
        return;
      }
      setDemoTasks((previous) =>
        previous.map((task) =>
          task.id === id
            ? {
                ...task,
                status: "queued",
                result: "Đã xếp hàng lại trong phiên demo. Kết quả sẽ cập nhật khi mô phỏng chạy.",
              }
            : task,
        ),
      );
    },
    refreshTasks,
    signOut: auth.logout,
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useCampus() {
  const value = useContext(Context);
  if (!value) throw new Error("CampusProvider required");
  return value;
}
