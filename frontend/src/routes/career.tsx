import { createFileRoute } from "@tanstack/react-router";
import { Career } from "@/features/campus/planning";
import { TodayCareer } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/career")({
  head: () => metadata("Cơ hội nghề nghiệp"),
  component: isLiveMode ? TodayCareer : Career,
});
