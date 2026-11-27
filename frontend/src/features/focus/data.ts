import { useEffect } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/lib/api/client";
import { runEventStream } from "@/lib/api/events";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type Entry = Schemas["Entry"];
export type ReviewPatch = Schemas["ReviewPatch"];
export type Scope = "inbox" | "unread" | "important" | "archive" | "all" | "calendar";

export function useEntries(source: "all" | "gmail" | "announcement", scope: Scope, q = "") {
  return useInfiniteQuery({
    queryKey: ["focus", "items", source, scope, q],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => request<Schemas["EntryPage"]>(
      `/focus/items?${new URLSearchParams({ source, scope, q, offset: String(pageParam) })}`, { signal },
    ),
    getNextPageParam: (page) => page.next_offset ?? undefined,
  });
}

export function useEntry(id: string | null) {
  return useQuery({
    queryKey: ["focus", "entry", id], enabled: Boolean(id),
    queryFn: ({ signal }) => request<Entry>(`/focus/items/${encodeURIComponent(id ?? "")}`, { signal }),
  });
}

export function useReview(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: ReviewPatch) =>
      request<Entry>(`/focus/items/${encodeURIComponent(id)}`, { method: "PATCH", body }),
    onSuccess: (entry) => {
      client.setQueryData(["focus", "entry", id], entry);
      void client.invalidateQueries({ queryKey: ["focus"] });
    },
  });
}

export function useOverview() {
  return useQuery({
    queryKey: ["focus", "overview"],
    queryFn: ({ signal }) => request<Schemas["Overview"]>("/focus/overview", { signal }),
  });
}

export function useIntegrations() {
  return useQuery({
    queryKey: ["focus", "integrations"],
    queryFn: ({ signal }) => request<Schemas["Integrations"]>("/focus/integrations", { signal }),
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ["focus", "profile"],
    queryFn: ({ signal }) => request<Schemas["Profile"]>("/focus/profile", { signal }),
    staleTime: 60_000,
  });
}

export function useFocusEvents() {
  const client = useQueryClient();
  useEffect(() => {
    const controller = new AbortController();
    let refresh: ReturnType<typeof setTimeout> | undefined;
    const invalidate = () => {
      if (refresh !== undefined) return;
      refresh = setTimeout(() => {
        refresh = undefined;
        void client.invalidateQueries({ queryKey: ["focus"] }, { cancelRefetch: false });
      }, 350);
    };
    void runEventStream({
      signal: controller.signal,
      onStatus: invalidate,
      onEvent: invalidate,
      onUnauthorized: () => window.dispatchEvent(new Event("campusflow:unauthorized")),
    });
    const fallback = setInterval(invalidate, 20_000);
    return () => {
      controller.abort();
      clearTimeout(refresh);
      clearInterval(fallback);
    };
  }, [client]);
}
