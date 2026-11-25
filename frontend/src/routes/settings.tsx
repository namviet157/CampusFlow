import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/features/campus/settings";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/settings")({
  head: () => metadata("Cài đặt cá nhân"),
  component: Settings,
});
