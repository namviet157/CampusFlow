import { createFileRoute } from "@tanstack/react-router";
import { Office } from "@/features/campus/ai";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/office")({
  head: () => metadata("Văn phòng AI"),
  component: Office,
});
