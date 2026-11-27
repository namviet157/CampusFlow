import { createFileRoute } from "@tanstack/react-router";
import { Feed } from "@/features/campus/information";
import { TodayFeed } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/feed")({
  head: () => metadata("Bảng tin đại học"),
  component: isLiveMode ? TodayFeed : Feed,
});
