import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/features/campus/settings";
import { TodaySettings } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/settings")({
  head: () => metadata("Cài đặt cá nhân"),
  component: isLiveMode ? TodaySettings : Settings,
});
