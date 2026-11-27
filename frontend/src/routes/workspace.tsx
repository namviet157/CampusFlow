import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/features/campus/ai";
import { TodayWorkspace } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/workspace")({
  head: () => metadata("AI Workspace"),
  component: isLiveMode ? TodayWorkspace : Workspace,
});
