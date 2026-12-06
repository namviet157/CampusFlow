import { createFileRoute } from "@tanstack/react-router";
import { Automations } from "@/features/campus/automations";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/automations")({
  head: () => metadata("Tự động hóa"),
  component: Automations,
});
