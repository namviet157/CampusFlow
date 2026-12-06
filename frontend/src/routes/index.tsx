import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/features/campus/dashboard";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/")({
  head: () => metadata("Tổng quan"),
  component: Dashboard,
});
