import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/features/campus/dashboard";
import { TodayDashboard } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/")({
  head: () => metadata("Tổng quan"),
  component: isLiveMode ? TodayDashboard : Dashboard,
});
