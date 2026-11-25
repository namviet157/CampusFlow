import { createFileRoute } from "@tanstack/react-router";
import { Planner } from "@/features/campus/planning";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/planner")({
  head: () => metadata("Lịch & Deadline"),
  component: Planner,
});
