import { createFileRoute } from "@tanstack/react-router";
import { Office } from "@/features/campus/ai";
import { TodayOffice } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/office")({
  head: () => metadata("Văn phòng AI"),
  component: isLiveMode ? TodayOffice : Office,
});
