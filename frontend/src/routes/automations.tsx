import { createFileRoute } from "@tanstack/react-router";
import { Automations } from "@/features/campus/automations";
import { TodayAutomations } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/automations")({
  head: () => metadata("Tự động hóa"),
  component: isLiveMode ? TodayAutomations : Automations,
});
