import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/features/campus/ai";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/workspace")({
  head: () => metadata("AI Workspace"),
  component: Workspace,
});
