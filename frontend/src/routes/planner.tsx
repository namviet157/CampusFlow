import { createFileRoute } from "@tanstack/react-router";
import { Planner } from "@/features/campus/planning";
import { TodayPlanner } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/planner")({
  head: () => metadata("Lịch & Deadline"),
  component: isLiveMode ? TodayPlanner : Planner,
});
