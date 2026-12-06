import { createFileRoute } from "@tanstack/react-router";
import { Analytics } from "@/features/campus/planning";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/analytics")({
  head: () => metadata("Báo cáo hoạt động"),
  component: Analytics,
});
