import type { AgentView, AuthView, IngestResult, TaskDetailView, TaskView } from "./types";
import { API_BASE } from "./config";

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

function notifyUnauthorized() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("campusflow:unauthorized"));
  }
}

async function errorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((item) => (typeof item === "object" && item && "msg" in item ? String(item.msg) : ""))
        .filter(Boolean)
        .join("; ");
    }
  } catch {
    // Non-JSON error body.
  }
  return response.statusText || `HTTP ${response.status}`;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT";
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-CampusFlow": "1",
    ...options.headers,
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const init: RequestInit = {
    method: options.method ?? "GET",
    credentials: "same-origin",
    headers,
  };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);
  if (options.signal) init.signal = options.signal;

  const response = await fetch(`${API_BASE}${path}`, init);

  if (response.status === 401) {
    notifyUnauthorized();
    throw new ApiError(401, await errorDetail(response));
  }
  if (!response.ok) {
    throw new ApiError(response.status, await errorDetail(response));
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  me: () => request<AuthView>("/me"),
  login: (password: string) => request<AuthView>("/login", { method: "POST", body: { password } }),
  logout: () => request<{ logged_out: boolean }>("/logout", { method: "POST", body: {} }),
  listAgents: () => request<AgentView[]>("/agents"),
  listTasks: () => request<TaskView[]>("/tasks"),
  getTask: (id: string) => request<TaskDetailView>(`/tasks/${encodeURIComponent(id)}`),
  createTask: (title: string, clientId: string) =>
    request<IngestResult>("/tasks", {
      method: "POST",
      body: { title, client_id: clientId },
    }),
  decideTask: (id: string, decision: "approve" | "reject") =>
    request<TaskView>(`/tasks/${encodeURIComponent(id)}/decision`, {
      method: "POST",
      body: { decision },
    }),
  cancelTask: (id: string) =>
    request<TaskView>(`/tasks/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      body: {},
    }),
  retryTask: (id: string) =>
    request<TaskView>(`/tasks/${encodeURIComponent(id)}/retry`, {
      method: "POST",
      body: {},
    }),
};
